import { connection } from "next/server";

// Server clock for Listen Together. Must never be prerendered or cached.
export async function GET() {
  await connection();
  return Response.json({ now: Date.now() }, { headers: { "Cache-Control": "no-store" } });
}
