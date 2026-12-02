import "server-only";

import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * Where registry claims live.
 *
 * - DATABASE_URL set: Neon Postgres. This is the production path.
 * - No DATABASE_URL outside production: a JSON file in .data/, so claiming can
 *   be exercised locally with no database. Never used on Vercel, whose
 *   filesystem is read only.
 * - No DATABASE_URL in production: claiming is switched off and the page says
 *   so, rather than failing on submit.
 *
 * Claims are never deleted. Undo sets removed_at, so the couple keeps a full
 * record of who claimed what and when, and a bad entry can be reverted.
 */

export type ClaimInput = {
  itemId: string;
  quantity: number;
  name: string;
  note: string | null;
  ip: string | null;
  /** Units the site may hand out for this item. */
  cap: number;
};

export type ClaimResult =
  | { ok: true; claimId: string; token: string }
  | { ok: false; reason: "full" | "rate_limited" | "unavailable" };

type StoredClaim = {
  id: string;
  itemId: string;
  quantity: number;
  name: string;
  note: string | null;
  tokenHash: string;
  ipHash: string | null;
  createdAt: string;
  removedAt: string | null;
};

/** Claims one visitor may make per hour. Generous for a real guest. */
const RATE_LIMIT_PER_HOUR = 10;

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");
const hashIp = (ip: string | null) =>
  ip ? sha256(`${process.env.REGISTRY_SALT ?? "the-wilts"}:${ip}`) : null;

export const claimsEnabled = () =>
  Boolean(process.env.DATABASE_URL) || process.env.NODE_ENV !== "production";

/* ------------------------------------------------------------------ Postgres */

let sqlClient: NeonQueryFunction<false, false> | null = null;
let schemaReady: Promise<void> | null = null;

function db() {
  sqlClient ??= neon(process.env.DATABASE_URL!);
  const sql = sqlClient;
  schemaReady ??= (async () => {
    await sql`
      CREATE TABLE IF NOT EXISTS registry_claims (
        id uuid PRIMARY KEY,
        item_id text NOT NULL,
        quantity integer NOT NULL CHECK (quantity > 0),
        name text NOT NULL,
        note text,
        token_hash text NOT NULL,
        ip_hash text,
        created_at timestamptz NOT NULL DEFAULT now(),
        removed_at timestamptz
      )`;
    await sql`
      CREATE INDEX IF NOT EXISTS registry_claims_active_item
      ON registry_claims (item_id) WHERE removed_at IS NULL`;
  })().catch((error) => {
    schemaReady = null;
    throw error;
  });
  return schemaReady.then(() => sql);
}

const pg = {
  async totals() {
    const sql = await db();
    const rows = (await sql`
      SELECT item_id, SUM(quantity)::int AS total
      FROM registry_claims WHERE removed_at IS NULL GROUP BY item_id`) as {
      item_id: string;
      total: number;
    }[];
    return Object.fromEntries(rows.map((r) => [r.item_id, r.total]));
  },

  async add(input: ClaimInput, ipHash: string | null): Promise<ClaimResult> {
    const sql = await db();
    if (ipHash) {
      const [{ n }] = (await sql`
        SELECT COUNT(*)::int AS n FROM registry_claims
        WHERE ip_hash = ${ipHash} AND created_at > now() - interval '1 hour'`) as {
        n: number;
      }[];
      if (n >= RATE_LIMIT_PER_HOUR) return { ok: false, reason: "rate_limited" };
    }

    const id = randomUUID();
    const token = randomBytes(24).toString("base64url");
    // The advisory lock serializes claims on one item for the length of the
    // transaction, so two guests racing for the last unit cannot both win.
    const [, inserted] = await sql.transaction([
      sql`SELECT pg_advisory_xact_lock(hashtext(${input.itemId}))`,
      sql`
        INSERT INTO registry_claims (id, item_id, quantity, name, note, token_hash, ip_hash)
        SELECT ${id}, ${input.itemId}, ${input.quantity}, ${input.name}, ${input.note},
               ${sha256(token)}, ${ipHash}
        WHERE (
          SELECT COALESCE(SUM(quantity), 0) FROM registry_claims
          WHERE item_id = ${input.itemId} AND removed_at IS NULL
        ) + ${input.quantity} <= ${input.cap}
        RETURNING id`,
    ]);
    return (inserted as unknown[]).length
      ? { ok: true, claimId: id, token }
      : { ok: false, reason: "full" };
  },

  async remove(claimId: string, token: string) {
    const sql = await db();
    const rows = await sql`
      UPDATE registry_claims SET removed_at = now()
      WHERE id = ${claimId} AND token_hash = ${sha256(token)} AND removed_at IS NULL
      RETURNING item_id`;
    return rows.length > 0;
  },
};

/* --------------------------------------------------------- Local file (dev) */

const FILE = path.join(process.cwd(), ".data", "registry-claims.json");
let fileQueue: Promise<unknown> = Promise.resolve();

/** Runs file operations one at a time, standing in for the advisory lock. */
function serialized<T>(fn: () => Promise<T>): Promise<T> {
  const run = fileQueue.then(fn, fn);
  fileQueue = run.catch(() => undefined);
  return run;
}

async function readClaims(): Promise<StoredClaim[]> {
  try {
    return JSON.parse(await readFile(FILE, "utf8")) as StoredClaim[];
  } catch {
    return [];
  }
}

async function writeClaims(claims: StoredClaim[]) {
  await mkdir(path.dirname(FILE), { recursive: true });
  await writeFile(FILE, JSON.stringify(claims, null, 2));
}

const file = {
  async totals() {
    const totals: Record<string, number> = {};
    for (const c of await readClaims()) {
      if (!c.removedAt) totals[c.itemId] = (totals[c.itemId] ?? 0) + c.quantity;
    }
    return totals;
  },

  add(input: ClaimInput, ipHash: string | null): Promise<ClaimResult> {
    return serialized(async () => {
      const claims = await readClaims();
      const hourAgo = Date.now() - 60 * 60 * 1000;
      const recent = claims.filter(
        (c) => ipHash && c.ipHash === ipHash && Date.parse(c.createdAt) > hourAgo,
      ).length;
      if (recent >= RATE_LIMIT_PER_HOUR) return { ok: false, reason: "rate_limited" };

      const taken = claims
        .filter((c) => c.itemId === input.itemId && !c.removedAt)
        .reduce((sum, c) => sum + c.quantity, 0);
      if (taken + input.quantity > input.cap) return { ok: false, reason: "full" };

      const id = randomUUID();
      const token = randomBytes(24).toString("base64url");
      claims.push({
        id,
        itemId: input.itemId,
        quantity: input.quantity,
        name: input.name,
        note: input.note,
        tokenHash: sha256(token),
        ipHash,
        createdAt: new Date().toISOString(),
        removedAt: null,
      });
      await writeClaims(claims);
      return { ok: true, claimId: id, token };
    });
  },

  remove(claimId: string, token: string) {
    return serialized(async () => {
      const claims = await readClaims();
      const claim = claims.find(
        (c) => c.id === claimId && c.tokenHash === sha256(token) && !c.removedAt,
      );
      if (!claim) return false;
      claim.removedAt = new Date().toISOString();
      await writeClaims(claims);
      return true;
    });
  },
};

/* ------------------------------------------------------------------- Public */

const backend = () => (process.env.DATABASE_URL ? pg : file);

/** Units claimed on the site, keyed by item id. Never includes names. */
export async function getClaimTotals(): Promise<Record<string, number>> {
  if (!claimsEnabled()) return {};
  return backend().totals();
}

export async function addClaim(input: ClaimInput): Promise<ClaimResult> {
  if (!claimsEnabled()) return { ok: false, reason: "unavailable" };
  return backend().add(input, hashIp(input.ip));
}

export async function removeClaim(claimId: string, token: string) {
  if (!claimsEnabled()) return false;
  return backend().remove(claimId, token);
}
