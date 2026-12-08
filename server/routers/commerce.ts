/**
 * Commerce router — backend-agnostic tRPC surface for the storefront.
 *
 * The router is intentionally thin: zod validates input, then delegates to the
 * named functions exported from `server/_core/printful`. Stripe is used only
 * to create the hosted payment session after the server revalidates the cart.
 */

import { z } from "zod";
import { TRPCError } from "@trpc/server";
import {
  addCartLines,
  createCart,
  getCart,
  getCollectionByHandle,
  getProductByHandle,
  listCollections,
  listProducts,
  listProductSummaries,
  removeCartLines,
  updateCartLines,
} from "../_core/printful";
import { createCheckoutSession, getCheckoutSummary } from "../_core/stripe";
import { publicProcedure, router } from "../_core/trpc";
import { referralFromRequest } from "../affiliates/service";

const cartLineInputSchema = z.object({
  variantId: z.string().min(1),
  quantity: z.number().int().min(1).max(99),
});

const cartLineUpdateSchema = z.object({
  lineId: z.string().min(1),
  /** 0 means "remove this line" — the route forwards to removeLines. */
  quantity: z.number().int().min(0).max(99),
});

export const commerceRouter = router({
  products: router({
    list: publicProcedure
      .input(
        z
          .object({
            first: z.number().int().min(1).max(100).optional(),
            collectionHandle: z.string().min(1).optional(),
          })
          .optional()
      )
      .query(async ({ input }) => {
        return listProducts(input ?? {});
      }),
    /** Slim card data (a few KB) instead of the full variant catalog. */
    summary: publicProcedure
      .input(
        z
          .object({
            first: z.number().int().min(1).max(100).optional(),
            collectionHandle: z.string().min(1).optional(),
            ids: z.array(z.string().regex(/^\d+$/)).max(50).optional(),
          })
          .optional()
      )
      .query(async ({ input }) => {
        return listProductSummaries(input ?? {});
      }),
    byHandle: publicProcedure
      .input(z.object({ handle: z.string().min(1) }))
      .query(async ({ input }) => {
        return getProductByHandle(input.handle);
      }),
  }),
  checkout: router({
    /** Read-only: confirms a Stripe Checkout session for the success page. */
    session: publicProcedure
      .input(
        z.object({
          sessionId: z.string().regex(/^cs_(live|test)_[A-Za-z0-9]{10,200}$/),
        })
      )
      .query(async ({ input }) => {
        return getCheckoutSummary(input.sessionId);
      }),
  }),
  collections: router({
    list: publicProcedure
      .input(
        z
          .object({ first: z.number().int().min(1).max(50).optional() })
          .optional()
      )
      .query(async ({ input }) => {
        return listCollections(input?.first);
      }),
    byHandle: publicProcedure
      .input(z.object({ handle: z.string().min(1) }))
      .query(async ({ input }) => {
        return getCollectionByHandle(input.handle);
      }),
  }),
  cart: router({
    create: publicProcedure
      .input(z.object({ lines: z.array(cartLineInputSchema).min(1).max(50) }))
      .mutation(async ({ input }) => {
        return createCart(input.lines);
      }),
    get: publicProcedure
      .input(z.object({ cartId: z.string().min(1) }))
      .query(async ({ input }) => {
        return getCart(input.cartId);
      }),
    addLines: publicProcedure
      .input(
        z.object({
          cartId: z.string().min(1),
          lines: z.array(cartLineInputSchema).min(1).max(50),
        })
      )
      .mutation(async ({ input }) => {
        return addCartLines(input.cartId, input.lines);
      }),
    updateLines: publicProcedure
      .input(
        z.object({
          cartId: z.string().min(1),
          lines: z.array(cartLineUpdateSchema).min(1).max(50),
        })
      )
      .mutation(async ({ input }) => {
        // qty 0 means "remove this line" — split the request so the client
        // never has to call two procedures for a single user gesture.
        const toRemove = input.lines
          .filter(l => l.quantity === 0)
          .map(l => l.lineId);
        const toUpdate = input.lines.filter(l => l.quantity > 0);

        let cart = null;
        if (toUpdate.length) {
          cart = await updateCartLines(input.cartId, toUpdate);
        }
        if (toRemove.length) {
          cart = await removeCartLines(input.cartId, toRemove);
        }
        if (!cart) cart = await getCart(input.cartId);
        return cart;
      }),
    removeLines: publicProcedure
      .input(
        z.object({
          cartId: z.string().min(1),
          lineIds: z.array(z.string().min(1)).min(1).max(50),
        })
      )
      .mutation(async ({ input }) => {
        return removeCartLines(input.cartId, input.lineIds);
      }),
    checkout: publicProcedure
      .input(
        z.object({
          cartId: z.string().min(1),
          origin: z.string().url(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const cart = await getCart(input.cartId);
        if (!cart) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Your cart has expired. Please add the items again.",
          });
        }
        const affiliate = await referralFromRequest(ctx.req).catch(() => null);
        const key = process.env.STRIPE_SECRET_KEY?.trim() ?? "";
        const keyMode = /^(sk|rk)_test_/.test(key) ? "stripe-test" : "stripe-live";
        return createCheckoutSession(
          cart,
          input.origin,
          affiliate?.code
            ? {
                code: affiliate.code,
                // Only prefill a code made with the same Stripe mode as the key.
                promotionCodeId:
                  affiliate.promoMode === keyMode
                    ? affiliate.stripePromotionCodeId
                    : null,
              }
            : null
        );
      }),
  }),
});

export type CommerceRouter = typeof commerceRouter;
