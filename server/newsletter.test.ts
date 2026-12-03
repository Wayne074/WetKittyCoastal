import { afterEach, describe, expect, it } from "vitest";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getEmailSubscribers, subscribeEmail, unsubscribeEmail } from "./db";

function createPublicContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {} } as unknown as TrpcContext["res"],
  };
}

async function withTempDataDir<T>(fn: (dir: string) => Promise<T>): Promise<T> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "wkc-newsletter-"));
  const previous = process.env.DATA_DIR;
  const previousDb = process.env.DATABASE_URL;
  process.env.DATA_DIR = dir;
  delete process.env.DATABASE_URL;
  try {
    return await fn(dir);
  } finally {
    if (previous === undefined) delete process.env.DATA_DIR;
    else process.env.DATA_DIR = previous;
    if (previousDb === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = previousDb;
    await fs.rm(dir, { recursive: true, force: true });
  }
}

describe("newsletter file store", () => {
  afterEach(() => {
    delete process.env.DATABASE_URL;
  });

  it("saves a signup to the file store when DATABASE_URL is not set", async () => {
    await withTempDataDir(async dir => {
      await subscribeEmail("  NewsLetter-Test@Example.com ", "homepage");
      const stored = await getEmailSubscribers(true);
      expect(stored).toHaveLength(1);
      expect(stored[0].email).toBe("newsletter-test@example.com");
      expect(stored[0].source).toBe("homepage");
      expect(stored[0].isSubscribed).toBe(true);
      const raw = JSON.parse(await fs.readFile(path.join(dir, "email-subscribers.json"), "utf8"));
      expect(raw).toHaveLength(1);
      expect(raw[0].email).toBe("newsletter-test@example.com");
    });
  });

  it("is idempotent and can unsubscribe", async () => {
    await withTempDataDir(async () => {
      await subscribeEmail("repeat@example.com", "homepage");
      await subscribeEmail("repeat@example.com", "newsletter-page");
      expect(await getEmailSubscribers(true)).toHaveLength(1);
      await unsubscribeEmail("repeat@example.com");
      expect(await getEmailSubscribers(true)).toHaveLength(0);
      expect(await getEmailSubscribers(false)).toHaveLength(1);
    });
  });

  it("features.newsletter.subscribe succeeds without a database", async () => {
    await withTempDataDir(async () => {
      const caller = appRouter.createCaller(createPublicContext());
      const result = await caller.features.newsletter.subscribe({
        email: "newsletter-test-dec2-2026@example.com",
        source: "homepage",
      });
      expect(result).toEqual({ success: true });
      const stored = await getEmailSubscribers(true);
      expect(stored.map(row => row.email)).toContain("newsletter-test-dec2-2026@example.com");
    });
  });
});
