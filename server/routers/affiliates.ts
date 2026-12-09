import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { publicProcedure, router } from "../_core/trpc";
import { readAffiliateData } from "../affiliates/store";
import {
  adminOverview,
  affiliateStats,
  applyAsAffiliate,
  approveAffiliate,
  checkAdminPassword,
  clearAdminCookie,
  isAdminConfigured,
  isAdminRequest,
  issueAdminCookie,
  markPayoutPaid,
  referralInfo,
  rejectAffiliate,
  saveSettings,
} from "../affiliates/service";

const adminProcedure = publicProcedure.use(({ ctx, next }) => {
  if (!isAdminRequest(ctx.req)) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: "Please sign in." });
  }
  return next();
});

// Very small in-memory throttle for password guesses (per IP).
const attempts = new Map<string, { count: number; until: number }>();

function wrap<T>(fn: () => Promise<T>) {
  return fn().catch(error => {
    if (error instanceof TRPCError) throw error;
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: error instanceof Error ? error.message : "Something went wrong",
    });
  });
}

export const affiliatesRouter = router({
  submitApplication: publicProcedure
    .input(
      z.object({
        name: z.string().trim().min(2).max(100),
        email: z.string().trim().email().max(320),
        paypalEmail: z.string().trim().email().max(320),
        socials: z.string().trim().min(2).max(500),
        note: z.string().trim().max(1000).default(""),
        // Honeypot: real people leave this empty.
        website: z.string().max(0).optional(),
      })
    )
    .mutation(async ({ input }) => {
      await applyAsAffiliate(input);
      return { ok: true };
    }),
  /** Public program numbers for /affiliates and /affiliates/terms (admin settings). */
  program: publicProcedure.query(async () => {
    const { settings } = await readAffiliateData();
    return settings;
  }),
  referral: publicProcedure.query(async ({ ctx }) => referralInfo(ctx.req)),
  stats: publicProcedure
    .input(z.object({ token: z.string().min(16).max(100) }))
    .query(async ({ input }) => {
      const stats = await affiliateStats(input.token);
      if (!stats) throw new TRPCError({ code: "NOT_FOUND", message: "Link not found" });
      return stats;
    }),
  admin: router({
    session: publicProcedure.query(({ ctx }) => ({
      configured: isAdminConfigured(),
      signedIn: isAdminRequest(ctx.req),
    })),
    login: publicProcedure
      .input(z.object({ password: z.string().min(1).max(200) }))
      .mutation(({ ctx, input }) => {
        const ip = ctx.req.ip || "unknown";
        const now = Date.now();
        const entry = attempts.get(ip);
        if (entry && entry.until > now && entry.count >= 5) {
          throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "Too many tries. Wait 15 minutes." });
        }
        if (!isAdminConfigured()) {
          throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Set AFFILIATE_ADMIN_PASSWORD first." });
        }
        if (!checkAdminPassword(input.password)) {
          const next = entry && entry.until > now ? entry.count + 1 : 1;
          attempts.set(ip, { count: next, until: now + 15 * 60 * 1000 });
          throw new TRPCError({ code: "UNAUTHORIZED", message: "Wrong password" });
        }
        attempts.delete(ip);
        issueAdminCookie(ctx.req, ctx.res);
        return { ok: true };
      }),
    logout: publicProcedure.mutation(({ ctx }) => {
      clearAdminCookie(ctx.res);
      return { ok: true };
    }),
    overview: adminProcedure.query(() => adminOverview()),
    saveSettings: adminProcedure
      .input(
        z.object({
          commissionPct: z.number().min(0).max(90),
          discountPct: z.number().min(0).max(90),
          cookieDays: z.number().int().min(1).max(365),
        })
      )
      .mutation(({ input }) => wrap(() => saveSettings(input))),
    approve: adminProcedure
      .input(z.object({ id: z.string().uuid(), code: z.string().max(20).optional() }))
      .mutation(({ input }) =>
        wrap(async () => {
          const a = await approveAffiliate(input.id, input.code || undefined);
          return { ok: true, code: a.code, promoMode: a.promoMode };
        })
      ),
    reject: adminProcedure
      .input(z.object({ id: z.string().uuid() }))
      .mutation(({ input }) => wrap(async () => { await rejectAffiliate(input.id); return { ok: true }; })),
    markPaid: adminProcedure
      .input(
        z.object({
          affiliateId: z.string().uuid(),
          amount: z.number().positive().max(100000),
          note: z.string().max(300).default(""),
        })
      )
      .mutation(({ input }) => wrap(async () => { await markPayoutPaid(input); return { ok: true }; })),
  }),
});
