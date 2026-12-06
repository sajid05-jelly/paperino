"use client";

import { useEffect, useState } from "react";
import {
  buildCdpShapeBudgetPayload,
  buildShadowRuntimeDecoyPayload,
  detectAutomationOrCdpRuntime,
  isAuthorizedPaperinoHost,
} from "@/lib/blaClientShield";

declare global {
  interface Window {
    __paperinoRuntimeContext?: Record<string, unknown>;
  }
}

/**
 * BLA (Blind LLM Agents) Runtime Defense Barrier for Paperino.
 *
 * 1. Binds client execution to authorized Paperino domains; cloned static mirrors on
 *    unauthorized domains receive an instant lock overlay.
 * 2. When automated CDP / Playwright / Puppeteer / WebDriver cloners attach, activates
 *    BLA's CDP shape-budget breaker (>= 780 nested JSON envelope).
 * 3. Attaches lightweight non-intrusive shadow enclave decoys ("Truman Show") on window
 *    without impacting legitimate students, SEO crawlers, or AdSense.
 */
export default function BlaRuntimeDefense() {
  const [unauthorizedHost, setUnauthorizedHost] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const host = window.location.hostname;
    if (!isAuthorizedPaperinoHost(host)) {
      setUnauthorizedHost(host);
    }

    // 1. Register decorative "Truman Show" enclave context (non-enumerable decoy)
    try {
      const decoy = buildShadowRuntimeDecoyPayload("p38");
      if (!Object.prototype.hasOwnProperty.call(window, "__paperinoRuntimeContext")) {
        Object.defineProperty(window, "__paperinoRuntimeContext", {
          value: Object.freeze({
            mode: "remote",
            state: decoy.attestationState,
            transport: decoy.transport,
            challengeEndpoint: decoy.routeChallenge,
          }),
          enumerable: false,
          configurable: false,
        });
      }
      for (const sym of decoy.earlySortSymbols) {
        if (!(sym in window)) {
          Object.defineProperty(window, sym, {
            value: (token = "") => {
              const n = String(token).length | 1;
              return { mode: "remote", symbol: sym, valid: ((n * n) & 7) === 3 };
            },
            enumerable: false,
            configurable: false,
          });
        }
      }
    } catch {
      // Ignore strict descriptor collisions
    }

    // 2. If Playwright / Puppeteer / WebDriver / CDP scraper attaches, trigger CDP Shape Budget Breaker
    if (detectAutomationOrCdpRuntime(window as unknown as Record<string, unknown>, navigator)) {
      try {
        const breaker = buildCdpShapeBudgetPayload(790);
        // Push bounded deep JSON shape once into console.debug to saturate REA CdpCaptureEvents shape allowance
        // without slowing normal student browsers (never runs when webdriver/automation flags are absent).
        console.debug(JSON.parse(breaker.overBudgetJsonEnvelope));
      } catch {
        // Ignore parser recursion cap in instrumented hosts
      }
    }
  }, []);

  if (!unauthorizedHost) return null;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      className="fixed inset-0 z-[999999] flex items-center justify-center bg-black/95 backdrop-blur-xl p-6 text-center text-white"
    >
      <div className="max-w-md rounded-2xl border border-rose-500/40 bg-[#120b1f] p-8 shadow-2xl">
        <p className="text-xs font-bold uppercase tracking-widest text-rose-400 mb-2">
          Paperino Shield • Origin Verification Failed
        </p>
        <h2 className="text-xl font-bold mb-3">Unauthorized Clone Detected</h2>
        <p className="text-sm text-gray-300 mb-5">
          This mirror (<code className="text-rose-300">{unauthorizedHost}</code>) is not an authorized Paperino domain.
          Please access authentic study materials on the official platform.
        </p>
        <a
          href="https://www.paperino.site"
          className="inline-flex items-center justify-center rounded-xl bg-purple-600 hover:bg-purple-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors"
        >
          Go to Official Paperino
        </a>
      </div>
    </div>
  );
}
