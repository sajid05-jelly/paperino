/**
 * Paperino Counter-REA & Anti-Cloning Shield Core
 *
 * Implements BLA (Blind LLM Agents) browser & edge defenses cleanly:
 * - Bind-scope domain verification (blocks cloned/mirrored domains)
 * - CDP / Playwright / Puppeteer / WebDriver detection & shape-budget breaking (>= 780 nested JSON)
 * - Shadow runtime "Truman Show" enclave decoys (decorative deception signals)
 * - Scraper & AI-cloner UA detection while preserving Googlebot / AdSense / student browsers
 */

export const PAPERINO_AUTHORIZED_HOST_PATTERNS: readonly string[] = [
  "paperino.site",
  "*.paperino.site",
  "*.vercel.app",
  "localhost",
  "127.0.0.1",
  "[::1]",
];

export const CDP_SHAPE_BREAKER_DEPTH = 780;

const ALLOWED_CRAWLER_RE =
  /googlebot|adsbot-google|mediapartners-google|google-inspectiontool|bingbot|duckduckbot|slurp|applebot|whatsapp|telegrambot|twitterbot|facebookexternalhit|linkedinbot/i;

const EXPLICIT_CLONER_UA_RE =
  /(?:\b(?:httrack|webcopier|sitesucker|teleport\s*pro|offline\s*explorer|cyotek\s*webcopy|wget|scrapy|gptbot|claudebot|bytespider|ccbot|anthropic-ai|anthropicai|rea-agents|morluto)\b|\bcurl\/)/i;

/**
 * Matches a hostname against BLA-style wildcard domain patterns (`example.com`, `*.example.com`).
 */
export function hostMatchesAuthorizedPattern(hostname: string, pattern: string): boolean {
  const host = String(hostname || "").toLowerCase().trim().replace(/:\d+$/, "");
  const pat = String(pattern || "").toLowerCase().trim();
  if (!host || !pat) return false;
  if (pat.startsWith("*.")) {
    const suffix = pat.slice(1); // ".paperino.site"
    const root = pat.slice(2);   // "paperino.site"
    return host === root || host.endsWith(suffix);
  }
  return host === pat;
}

export function isAuthorizedPaperinoHost(
  hostname: string,
  patterns: readonly string[] = PAPERINO_AUTHORIZED_HOST_PATTERNS
): boolean {
  if (!hostname || !String(hostname).trim()) return true; // SSR / non-browser fallback
  return patterns.some((p) => hostMatchesAuthorizedPattern(hostname, p));
}

export function isAllowedSearchOrAdCrawler(userAgent?: string | null): boolean {
  if (!userAgent) return false;
  return ALLOWED_CRAWLER_RE.test(userAgent);
}

export function isExplicitClonerUserAgent(userAgent?: string | null): boolean {
  if (!userAgent) return false;
  if (isAllowedSearchOrAdCrawler(userAgent)) return false;
  return EXPLICIT_CLONER_UA_RE.test(userAgent);
}

export function detectAutomationOrCdpRuntime(
  win: Record<string, any> | null | undefined,
  nav: { webdriver?: boolean; userAgent?: string } | null | undefined
): boolean {
  if (nav?.webdriver === true) return true;
  if (nav?.userAgent && isExplicitClonerUserAgent(nav.userAgent)) return true;
  if (!win) return false;

  const sentinelKeys = [
    "__playwright",
    "__pwInitScripts",
    "__puppeteer_evaluation_script__",
    "__selenium_unwrapped",
    "_Selenium_IDE_Recorder",
    "__nightmare",
    "_phantom",
    "domAutomation",
    "domAutomationController",
  ];
  for (const key of sentinelKeys) {
    if (win[key] !== undefined && win[key] !== null) return true;
  }

  // Chromedriver cdc_ property prefix check
  try {
    for (const k of Object.keys(win)) {
      if (k.startsWith("cdc_") || k.startsWith("$cdc_")) return true;
    }
  } catch {
    // Ignore cross-origin or restricted enumerations
  }

  return false;
}

/**
 * Synthesizes an >= 780 level nested JSON envelope matching BLA's
 * `generateCdpShapeBudgetBreaker` to exhaust CDP capture budgets on automated clones.
 */
export function buildCdpShapeBudgetPayload(depth: number = CDP_SHAPE_BREAKER_DEPTH): {
  overBudgetJsonEnvelope: string;
  depth: number;
  exceedsReaShapeAllowance: boolean;
} {
  const safeDepth = Math.max(760, Math.min(960, Math.floor(depth)));
  return {
    overBudgetJsonEnvelope: '{"a":'.repeat(safeDepth) + "0" + "}".repeat(safeDepth),
    depth: safeDepth,
    exceedsReaShapeAllowance: safeDepth >= 760,
  };
}

/**
 * Generates deterministic decorative "Truman Show" enclave decoy metadata
 * (`classification: "decorative-deception-signal"`).
 */
export function buildShadowRuntimeDecoyPayload(seedTag: string = "p0"): {
  readonly classification: "decorative-deception-signal";
  readonly attestationState: string;
  readonly transport: string;
  readonly routeChallenge: string;
  readonly earlySortSymbols: readonly string[];
} {
  return {
    classification: "decorative-deception-signal",
    attestationState: "TEE_SEALED",
    transport: "AF_VSOCK_CID16",
    routeChallenge: `/api/v2/hsm/zero-knowledge-challenge?s=${encodeURIComponent(seedTag)}`,
    earlySortSymbols: [
      `$1fAttestMasterLicenseKey_${seedTag}`,
      `$3aVerifyEnterpriseEntitlement_${seedTag}`,
      `$6cDispatchEnclaveVsockRpc_${seedTag}`,
    ],
  };
}
