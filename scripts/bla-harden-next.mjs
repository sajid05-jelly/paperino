import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { pathToFileURL } from "node:url";

const ROOT = process.cwd();
const AUDIT_ONLY = process.argv.includes("--audit-only");

const blaEntryPath = path.join(ROOT, "node_modules", "bla-agents", "dist", "index.js");
const bla = await import(pathToFileURL(blaEntryPath).href);

const CORE_LOGIC_RE =
  /BlaRuntimeDefense|__paperinoRuntimeContext|api\/download|api\/user\/sync-plan|api\/razorpay|api\/ats|api\/career-dna|triggerSecureDownload|PlanGateContext|canAccess|weekly-challenges|challenge-submit/;
const MAX_FULL_AST_CHUNKS = 14;

function walkFiles(dir, filterFn) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full, filterFn));
    } else if (!filterFn || filterFn(full)) {
      out.push(full);
    }
  }
  return out;
}

function runSourceSecretAudit() {
  const srcDir = path.join(ROOT, "src");
  const files = walkFiles(srcDir, (f) => /\.(?:ts|tsx|js|mjs)$/i.test(f));
  const findings = [];

  for (const file of files) {
    // Only scan client-shipped dirs (components, context, lib/blaClientShield) for leaked private literals
    const rel = path.relative(ROOT, file).replace(/\\/g, "/");
    if (rel.startsWith("src/app/api/")) continue;
    const content = fs.readFileSync(file, "utf8");
    try {
      const fileFindings = bla.lintPlaintextSecretsSource(content, rel);
      for (const finding of fileFindings) {
        // Ignore intentionally public client strings or regex/test signatures
        if (finding.kind === "high-entropy" || finding.kind === "bearer") continue;
        findings.push({ file: rel, ...finding });
      }
    } catch {
      // Non-JS/TS syntax edge cases skipped gracefully
    }
  }

  return { scannedFiles: files.length, highConfidenceSecrets: findings };
}

const audit = runSourceSecretAudit();
console.log(
  `[BLA Audit] Scanned ${audit.scannedFiles} src files. High-confidence client secret leaks: ${audit.highConfidenceSecrets.length}`
);
if (audit.highConfidenceSecrets.length > 0) {
  console.warn("[BLA Audit] Findings:", audit.highConfidenceSecrets.slice(0, 10));
}

if (AUDIT_ONLY) {
  process.exit(0);
}

const chunksDir = path.join(ROOT, ".next", "static", "chunks");
if (!fs.existsSync(chunksDir)) {
  console.error(`[BLA Harden] Chunks directory not found at ${chunksDir}. Run 'next build' first.`);
  process.exit(1);
}

const jsFiles = walkFiles(chunksDir, (f) => f.endsWith(".js")).sort();
const seedBase = process.env.BLA_BUILD_SEED || `paperino-prod-${process.env.VERCEL_GIT_COMMIT_SHA || "v3.8"}`;

// Rank candidate chunks so core business/defense logic gets full BLA AST protection within mobile-friendly budget
const candidates = jsFiles.map((filePath) => {
  const relName = path.relative(chunksDir, filePath).replace(/\\/g, "/");
  const rawCode = fs.readFileSync(filePath, "utf8");
  const isRuntimeDefense = /__paperinoRuntimeContext|BlaRuntimeDefense/.test(rawCode);
  const isCoreLogic = CORE_LOGIC_RE.test(rawCode);
  return {
    filePath,
    relName,
    rawCode,
    rawBytes: Buffer.byteLength(rawCode, "utf8"),
    isRuntimeDefense,
    isCoreLogic,
  };
});

// Prioritize runtime defense + smallest/cleanest core logic chunks (up to MAX_FULL_AST_CHUNKS)
const astSelected = new Set(
  candidates
    .filter((c) => c.isRuntimeDefense || c.isCoreLogic)
    .sort((a, b) => {
      if (a.isRuntimeDefense !== b.isRuntimeDefense) return a.isRuntimeDefense ? -1 : 1;
      return a.rawBytes - b.rawBytes;
    })
    .slice(0, MAX_FULL_AST_CHUNKS)
    .map((c) => c.relName)
);

const t0 = Date.now();
let astProtectedCount = 0;
let honeyMapsCount = 0;
let skippedAstCount = 0;
let rawTotalBytes = 0;
let outTotalBytes = 0;
const protectedSummaries = [];

for (const item of candidates) {
  rawTotalBytes += item.rawBytes;
  let workingCode = item.rawCode.replace(/(?:^|\r?\n)\/\/[#@]\s*sourceMappingURL=[^\r\n]*\r?\n?$/gm, "\n");
  const chunkSeed = bla.deriveSeedLabel(seedBase, item.relName);
  const prng = new bla.SeededPrng(chunkSeed);

  if (astSelected.has(item.relName)) {
    const intensity = item.isRuntimeDefense ? "balanced" : "stealth";
    try {
      const shielded = bla.transformJavaScriptWithBlaShield(workingCode, {
        intensity,
        seed: chunkSeed,
        filename: item.relName,
        sourceType: "script",
        loader: "js",
      });
      // Strip any directive comments added before appending our honey sourcemap pointer
      const candidateCode = shielded.code.replace(/(?:^|\r?\n)\/\/[#@]\s*sourceMappingURL=[^\r\n]*\r?\n?$/gm, "\n");
      new vm.Script(candidateCode, { filename: item.relName });
      workingCode = candidateCode;
      astProtectedCount++;
      protectedSummaries.push({
        chunk: item.relName,
        intensity,
        decoyFunctions: shielded.decoyFunctionsInjected,
        xrefs: shielded.fakeCrossReferencesCreated,
        candidateBranches: shielded.primitiveCandidateBranchesCreated,
      });
    } catch (err) {
      skippedAstCount++;
      console.warn(`[BLA Harden] AST pass skipped for ${item.relName}: ${err.message}`);
    }
  }

  // Emit deterministic VLQ v3 Honey SourceMap for every chunk so Wakaru / SourceMapDecoder crawlers chase decoys
  const mapPath = `${item.filePath}.map`;
  const baseFileName = path.basename(item.filePath);
  const mapBaseName = `${baseFileName}.map`;
  const chaff = bla.generateChaffPayloads(prng, "balanced");
  const honeyMap = bla.generateHoneySourceMap(
    baseFileName,
    Math.min(500, workingCode.split("\n").length),
    prng,
    chaff
  );
  fs.writeFileSync(mapPath, honeyMap.jsonString, "utf8");
  honeyMapsCount++;

  const finalChunkCode = `${workingCode.trimEnd()}\n//# sourceMappingURL=${mapBaseName}\n`;
  fs.writeFileSync(item.filePath, finalChunkCode, "utf8");
  outTotalBytes += Buffer.byteLength(finalChunkCode, "utf8");
}

const manifest = {
  schema: "paperino-bla-harden/v1",
  blaVersion: bla.BLA_IDENTITY?.version || "3.8.0",
  generatedAt: new Date().toISOString(),
  durationMs: Date.now() - t0,
  totalChunks: candidates.length,
  astProtectedChunks: astProtectedCount,
  skippedAstChunks: skippedAstCount,
  honeySourceMapsEmitted: honeyMapsCount,
  rawChunksKB: Math.round(rawTotalBytes / 1024),
  hardenedChunksKB: Math.round(outTotalBytes / 1024),
  protectedSummaries,
};

fs.writeFileSync(path.join(ROOT, ".next", "bla-manifest.json"), JSON.stringify(manifest, null, 2), "utf8");

console.log(
  `[BLA Harden] Complete in ${manifest.durationMs}ms | AST-shielded: ${astProtectedCount}/${candidates.length} core chunks | Honey SourceMaps: ${honeyMapsCount} | Size: ${manifest.rawChunksKB} KB -> ${manifest.hardenedChunksKB} KB`
);
