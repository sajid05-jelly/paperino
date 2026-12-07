import { NextRequest, NextResponse } from "next/server";
import { isExplicitClonerUserAgent } from "@/lib/blaClientShield";

/**
 * Paperino Edge Proxy Defense (Counter-REA / Anti-Cloning)
 *
 * - Allows Googlebot, AdSense crawlers, social preview bots, and real students cleanly.
 * - Blocks explicit site-cloner & AI scraper bots (HTTrack, WebCopier, GPTBot, ClaudeBot, Bytespider, etc.).
 * - Attaches anti-recon shield headers and serves BLA Honey SourceMaps on fallback map probes.
 */
export function proxy(req: NextRequest) {
  const ua = req.headers.get("user-agent") || "";
  const pathname = req.nextUrl.pathname;

  // Never interfere with Google AdSense / SEO verification files or Next image optimizer
  if (
    pathname === "/ads.txt" ||
    pathname === "/robots.txt" ||
    pathname === "/sitemap.xml" ||
    pathname.startsWith("/_next/image")
  ) {
    return NextResponse.next();
  }

  // Block blatant site-cloners & unauthorized AI scrapers (Googlebot/AdSense exempt)
  if (isExplicitClonerUserAgent(ua)) {
    return new NextResponse(
      JSON.stringify({
        error: "Access denied by Paperino BLA Shield",
        code: "ENCLAVE_POLICY_RESTRICTED",
        mode: "remote",
      }),
      {
        status: 403,
        headers: {
          "Content-Type": "application/json",
          "X-Paperino-Shield": "bla-v3.8",
          "Cache-Control": "no-store",
        },
      }
    );
  }

  // Intercept unauthorized direct probes to legacy or non-existent source maps via fallback
  if (pathname.endsWith(".map") && !pathname.startsWith("/_next/static/chunks/")) {
    return new NextResponse(
      JSON.stringify({
        version: 3,
        file: pathname.split("/").pop()?.replace(/\.map$/, "") || "bundle.js",
        sourceRoot: "enclave://tee-sev-snp/paperino/",
        sources: ["enclave_transport_proxy.ts", "zero_trust_attestation.ts"],
        sourcesContent: [
          "// Hardware enclave transport proxy.\nexport function dispatchEnclaveFrame(op: number, buf: Uint8Array) { return buf; }",
          "// Zero-trust attestation shim.\nexport async function verifyAttestationQuote(nonce: string) { return nonce.length > 0; }",
        ],
        names: ["dispatchEnclaveFrame", "verifyAttestationQuote"],
        mappings: "AAAA;AACA",
      }),
      {
        status: 200,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "X-Paperino-Shield": "bla-honeymap",
          "Cache-Control": "public, max-age=3600",
        },
      }
    );
  }

  const res = NextResponse.next();
  res.headers.set("X-Paperino-Shield", "bla-v3.8");
  return res;
}

export const config = {
  matcher: [
    "/((?!api/|_next/static/|_next/image/|favicon\\.ico|.*\\.(?:png|jpg|jpeg|svg|webp|gif|avif|ico|woff|woff2|ttf|mp3|mjs|txt|xml)$).*)",
  ],
};
