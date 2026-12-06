import test from "node:test";
import assert from "node:assert/strict";
import {
  buildCdpShapeBudgetPayload,
  buildShadowRuntimeDecoyPayload,
  detectAutomationOrCdpRuntime,
  isAllowedSearchOrAdCrawler,
  isAuthorizedPaperinoHost,
  isExplicitClonerUserAgent,
} from "../src/lib/blaClientShield.ts";
import {
  transformJavaScriptWithBlaShield,
  generateHoneySourceMap,
  generateChaffPayloads,
  SeededPrng,
} from "bla-agents";

test("Paperino BLA Counter-REA & Anti-Cloning Shield", async (t) => {
  await t.test("authorizes official Paperino, Vercel preview, and localhost domains only", () => {
    assert.equal(isAuthorizedPaperinoHost("www.paperino.site"), true);
    assert.equal(isAuthorizedPaperinoHost("paperino.site"), true);
    assert.equal(isAuthorizedPaperinoHost("paperino-git-main.vercel.app"), true);
    assert.equal(isAuthorizedPaperinoHost("localhost"), true);
    assert.equal(isAuthorizedPaperinoHost("127.0.0.1"), true);

    assert.equal(isAuthorizedPaperinoHost("paperino-clone.xyz"), false);
    assert.equal(isAuthorizedPaperinoHost("evilpaperino.site"), false);
    assert.equal(isAuthorizedPaperinoHost("studyhub-mirror.com"), false);
  });

  await t.test("exempts Googlebot & AdSense crawlers while blocking explicit site cloners", () => {
    assert.equal(
      isAllowedSearchOrAdCrawler("Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"),
      true
    );
    assert.equal(isExplicitClonerUserAgent("Mediapartners-Google"), false);
    assert.equal(isExplicitClonerUserAgent("AdsBot-Google (+http://www.google.com/adsbot.html)"), false);
    assert.equal(
      isExplicitClonerUserAgent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36"),
      false
    );

    assert.equal(isExplicitClonerUserAgent("HTTrack 3.49-2"), true);
    assert.equal(isExplicitClonerUserAgent("GPTBot/1.0"), true);
    assert.equal(isExplicitClonerUserAgent("ClaudeBot/1.0"), true);
    assert.equal(isExplicitClonerUserAgent("rea-agents/1.0"), true);
    assert.equal(isExplicitClonerUserAgent("curl/8.4.0"), true);
  });

  await t.test("detects Playwright, Puppeteer, WebDriver, and Chromedriver automation runtimes cleanly", () => {
    assert.equal(detectAutomationOrCdpRuntime({}, { webdriver: false, userAgent: "Mozilla/5.0 Chrome/131.0" }), false);
    assert.equal(detectAutomationOrCdpRuntime({}, { webdriver: true }), true);
    assert.equal(detectAutomationOrCdpRuntime({ __playwright: {} }, { webdriver: false }), true);
    assert.equal(detectAutomationOrCdpRuntime({ __puppeteer_evaluation_script__: true }, {}), true);
    assert.equal(detectAutomationOrCdpRuntime({ cdc_adoQpoasnfa76pfcZLmcfl_Array: [] }, {}), true);
  });

  await t.test("generates >=760-depth CDP shape budget breaker and valid shadow runtime decoys", () => {
    const breaker = buildCdpShapeBudgetPayload(780);
    assert.equal(breaker.exceedsReaShapeAllowance, true);
    assert.equal(breaker.depth, 780);
    const parsed = JSON.parse(breaker.overBudgetJsonEnvelope);
    assert.equal(typeof parsed, "object");

    const decoy = buildShadowRuntimeDecoyPayload("unit");
    assert.equal(decoy.classification, "decorative-deception-signal");
    assert.ok(decoy.earlySortSymbols.every((s) => s.startsWith("$")));
  });

  await t.test("bla-agents AST shield and Honey SourceMap v3 produce valid JS and decoy map", () => {
    const sample = `(function(){ window.__paperinoTest = 42; return window.__paperinoTest + 8; })();`;
    const prng = new SeededPrng("paperino-unit-seed");
    const shielded = transformJavaScriptWithBlaShield(sample, {
      intensity: "stealth",
      seed: "paperino-unit-seed",
      filename: "chunk-test.js",
      sourceType: "script",
      loader: "js",
    });
    assert.ok(shielded.decoyFunctionsInjected > 0);
    assert.ok(shielded.code.length > sample.length);

    const chaff = generateChaffPayloads(prng, "balanced");
    const honey = generateHoneySourceMap("chunk-test.js", 25, prng, chaff);
    const mapJson = JSON.parse(honey.jsonString);
    assert.equal(mapJson.version, 3);
    assert.ok(Array.isArray(mapJson.sources) && mapJson.sources.length >= 2);
  });
});
