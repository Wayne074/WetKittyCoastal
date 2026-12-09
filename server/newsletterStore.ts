/**
 * Newsletter signups without MySQL: one JSON document (email-subscribers.json)
 * in the doc store (DATA_DIR file on Node, KV on Cloudflare Workers).
 */
import { docStore } from "./_core/docStore";

type FileSubscriber = {
  email: string;
  source?: string;
  isSubscribed: boolean;
  createdAt: string;
};

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

const SUBSCRIBER_DOC = "email-subscribers.json";

let subscriberFileQueue: Promise<unknown> = Promise.resolve();

function withSubscriberFile<T>(fn: () => Promise<T>): Promise<T> {
  const run = subscriberFileQueue.then(fn, fn);
  subscriberFileQueue = run.then(
    () => undefined,
    () => undefined
  );
  return run;
}

async function readSubscriberFile(): Promise<FileSubscriber[]> {
  const raw = await docStore().read(SUBSCRIBER_DOC);
  if (raw === null) return [];
  const parsed = JSON.parse(raw) as unknown;
  return Array.isArray(parsed) ? (parsed as FileSubscriber[]) : [];
}

async function writeSubscriberFile(records: FileSubscriber[]) {
  await docStore().write(SUBSCRIBER_DOC, `${JSON.stringify(records, null, 2)}\n`);
}

export async function subscribeEmailToFile(email: string, source?: string) {
  await withSubscriberFile(async () => {
    const records = await readSubscriberFile();
    const existing = records.find(record => record.email === email);
    if (existing) {
      existing.isSubscribed = true;
      if (source) existing.source = source;
    } else {
      records.push({
        email,
        source,
        isSubscribed: true,
        createdAt: new Date().toISOString(),
      });
    }
    await writeSubscriberFile(records);
  });
}

export async function unsubscribeEmailInFile(normalized: string) {
  await withSubscriberFile(async () => {
    const records = await readSubscriberFile();
    const existing = records.find(record => record.email === normalized);
    if (existing) {
      existing.isSubscribed = false;
      await writeSubscriberFile(records);
    }
  });
}

export async function listSubscribersInFile(isSubscribed = true) {
  const records = await withSubscriberFile(() => readSubscriberFile());
  return records
    .filter(record => record.isSubscribed === isSubscribed)
    .map(record => ({
      id: 0,
      email: record.email,
      source: record.source ?? null,
      isSubscribed: record.isSubscribed,
      createdAt: new Date(record.createdAt),
    }));
}
