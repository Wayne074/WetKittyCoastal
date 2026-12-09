// Minimal Cloudflare Workers types, so `tsc` passes without adding
// @cloudflare/workers-types to the Node app's dependencies.
declare module "cloudflare:workers" {
  export const env: Record<string, unknown>;
}
declare module "cloudflare:node" {
  export function handleAsNodeRequest(
    port: number,
    request: Request,
    env?: unknown,
    ctx?: ExecutionContext
  ): Promise<Response>;
}
interface KVNamespace {
  get(key: string, options?: { cacheTtl?: number }): Promise<string | null>;
  get<T>(key: string, options: { type: "json"; cacheTtl?: number }): Promise<T | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
}
interface Fetcher {
  fetch(input: string | Request, init?: RequestInit): Promise<Response>;
}
interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}
type ExportedHandler<Env = unknown> = {
  fetch?: (request: Request, env: Env, ctx: ExecutionContext) => Response | Promise<Response>;
};
