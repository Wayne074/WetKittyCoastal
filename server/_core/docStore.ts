/**
 * Where the small JSON data files live (affiliates.json, email-subscribers.json).
 *
 * Node (Hostinger, preview): files in DATA_DIR, written atomically.
 * Cloudflare Worker: the worker entry calls setDocStore() with a KV-backed
 * store, so the same affiliate/newsletter code runs unchanged.
 */
import fs from "node:fs/promises";
import path from "node:path";

export type DocStore = {
  /** Raw text of the document, or null if it does not exist yet. */
  read(name: string): Promise<string | null>;
  write(name: string, text: string): Promise<void>;
};

export function dataDir() {
  return process.env.DATA_DIR || path.resolve(process.cwd(), "..", "wkc-data");
}

export const fileDocStore: DocStore = {
  async read(name) {
    try {
      return await fs.readFile(path.join(dataDir(), name), "utf8");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw error;
    }
  },
  async write(name, text) {
    await fs.mkdir(dataDir(), { recursive: true });
    const dest = path.join(dataDir(), name);
    const tmp = `${dest}.${process.pid}.${Date.now()}.tmp`;
    await fs.writeFile(tmp, text, "utf8");
    await fs.rename(tmp, dest);
  },
};

let current: DocStore = fileDocStore;

export function setDocStore(store: DocStore) {
  current = store;
}

export function docStore(): DocStore {
  return current;
}
