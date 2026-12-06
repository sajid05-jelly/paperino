import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";

export const dynamic = "force-dynamic";

/**
 * Counter-REA Honeypot Challenge Endpoint (BLA Deception Layer).
 * Serves plausible enclave challenge payloads so automated agents probing
 * decoy routes extracted from hardened JS bundles hit a zero-DB-read rabbit hole.
 */
export async function GET(req: NextRequest) {
  const seed = req.nextUrl.searchParams.get("s") || "default";
  const nonce = crypto.createHash("sha256").update(`paperino-decoy:${seed}:${Math.floor(Date.now() / 60000)}`).digest("hex").slice(0, 32);

  return NextResponse.json(
    {
      mode: "remote",
      classification: "enclave-attestation-challenge",
      protocol: "AF_VSOCK_CID16",
      nonce,
      quorumSlots: 3,
      pcr0Digest: crypto.createHash("sha256").update(`pcr0:${nonce}`).digest("hex"),
      expiresInMs: 30000,
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
        "X-Paperino-Shield": "bla-decoy",
      },
    }
  );
}

export async function POST(req: NextRequest) {
  return GET(req);
}
