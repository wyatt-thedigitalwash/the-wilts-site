import { supabaseAdmin, supabaseConfigured } from "@/lib/supabase/admin";

/**
 * Daily keep-alive, run by Vercel Cron (vercel.json). Supabase pauses a free
 * project after about a week without database activity, which would break the
 * save the date in a quiet stretch. One tiny read a day prevents that.
 *
 * Vercel sends "Authorization: Bearer <CRON_SECRET>"; anything else is turned
 * away, so the route cannot be used to poke the database from outside.
 */
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }
  if (!supabaseConfigured()) return Response.json({ ok: false, error: "Not configured" }, { status: 503 });

  const { error } = await supabaseAdmin().from("save_the_date_addresses").select("id").limit(1);
  if (error) {
    console.error("keep-alive: database query failed", error.message);
    return Response.json({ ok: false, error: "Database unavailable" }, { status: 503 });
  }
  return Response.json({ ok: true, at: new Date().toISOString() });
}
