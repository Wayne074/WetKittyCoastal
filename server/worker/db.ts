/**
 * Cloudflare Worker replacement for server/db.ts (swapped in by
 * scripts/build-worker.mjs) so MySQL/drizzle stay out of the Worker bundle.
 * Behaves exactly like db.ts with no DATABASE_URL: newsletter signups go to
 * the doc store (KV), everything else reports that no database is available.
 */
import {
  listSubscribersInFile,
  normalizeEmail,
  subscribeEmailToFile,
  unsubscribeEmailInFile,
} from "../newsletterStore";

const unavailable = (): never => {
  throw new Error("Database not available");
};

export async function getDb(): Promise<null> {
  return null;
}

export async function upsertUser(_user: unknown): Promise<void> {}

export async function getUserByOpenId(_openId: string): Promise<undefined> {
  return undefined;
}

export async function subscribeEmail(email: string, source?: string) {
  await subscribeEmailToFile(normalizeEmail(email), source);
}

export async function unsubscribeEmail(email: string) {
  await unsubscribeEmailInFile(normalizeEmail(email));
}

export async function getEmailSubscribers(isSubscribed = true) {
  return listSubscribersInFile(isSubscribed);
}

export async function addToWishlist(..._args: unknown[]): Promise<any> {
  return unavailable();
}

export async function removeFromWishlist(..._args: unknown[]): Promise<any> {
  return unavailable();
}

export async function getUserWishlist(..._args: unknown[]): Promise<any> {
  return unavailable();
}

export async function isInWishlist(..._args: unknown[]): Promise<any> {
  return unavailable();
}

export async function createReview(..._args: unknown[]): Promise<any> {
  return unavailable();
}

export async function getProductReviews(..._args: unknown[]): Promise<any> {
  return unavailable();
}

export async function getProductRating(..._args: unknown[]): Promise<any> {
  return unavailable();
}

export async function getOrCreateLoyaltyAccount(..._args: unknown[]): Promise<any> {
  return unavailable();
}

export async function addLoyaltyPoints(..._args: unknown[]): Promise<any> {
  return unavailable();
}

export async function getLoyaltyAccount(..._args: unknown[]): Promise<any> {
  return unavailable();
}

export async function getLoyaltyTransactions(..._args: unknown[]): Promise<any> {
  return unavailable();
}

export async function getUpcomingEvents(..._args: unknown[]): Promise<any> {
  return unavailable();
}

export async function getEventById(..._args: unknown[]): Promise<any> {
  return unavailable();
}

export async function rsvpToEvent(..._args: unknown[]): Promise<any> {
  return unavailable();
}

export async function getEventRsvps(..._args: unknown[]): Promise<any> {
  return unavailable();
}

export async function uploadCommunityPhoto(..._args: unknown[]): Promise<any> {
  return unavailable();
}

export async function getApprovedCommunityPhotos(..._args: unknown[]): Promise<any> {
  return unavailable();
}

export async function likePhoto(..._args: unknown[]): Promise<any> {
  return unavailable();
}

export async function unlikePhoto(..._args: unknown[]): Promise<any> {
  return unavailable();
}
