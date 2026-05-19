import { Redis } from "ioredis";
import { env } from "../config/env.js";

let client: Redis | null = null;

export function getRedis(): Redis | null {
  if (!env.REDIS_URL) return null;
  if (!client) {
    client = new Redis(env.REDIS_URL);
    client.on("error", (err: Error) => {
      console.error("[redis]", err.message);
    });
  }
  return client;
}

export async function cacheGet<T>(key: string): Promise<T | null> {
  const r = getRedis();
  if (!r) return null;
  try {
    const raw = await r.get(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function cacheSet(key: string, value: unknown, ttlSeconds?: number): Promise<void> {
  const r = getRedis();
  if (!r) return;
  try {
    const s = JSON.stringify(value);
    if (ttlSeconds) await r.setex(key, ttlSeconds, s);
    else await r.set(key, s);
  } catch {
    /* noop */
  }
}

export async function cacheDel(...keys: string[]): Promise<void> {
  const r = getRedis();
  if (!r || keys.length === 0) return;
  try {
    await r.del(...keys);
  } catch {
    /* noop */
  }
}

export const CACHE_KEYS = {
  MK_LIST: "krs:mk:list",
  DASHBOARD: "krs:admin:dashboard",
} as const;


/* noop */
/* noop */
/* noop */
/* noop */