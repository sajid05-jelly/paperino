"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";

const ADSENSE_CLIENT_ID = "ca-pub-7388792038614675";

const AD_ELIGIBLE_EXACT = new Set([
  "/",
  "/courses",
  "/repeated-vault",
  "/gpa",
  "/grades",
  "/attendance-mafia",
  "/pulse",
  "/pricing",
  "/blog",
  "/about",
  "/advertise",
  "/contact",
  "/privacy",
  "/terms",
  "/disclaimer",
]);

const AD_ELIGIBLE_PREFIXES = ["/srm/", "/courses/", "/blog/"];

function isAdEligiblePath(pathname: string | null): boolean {
  if (!pathname) return false;
  const normalized = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  if (AD_ELIGIBLE_EXACT.has(normalized)) return true;
  return AD_ELIGIBLE_PREFIXES.some((prefix) => normalized.startsWith(prefix));
}

/**
 * Loads Google AdSense Auto Ads strictly on publisher-content and free-tool routes,
 * never on login, admin, game, maintenance, 404, paywall-locked, or noindex pages.
 */
export default function AdSenseLoader() {
  const pathname = usePathname();
  const [allowLoad, setAllowLoad] = useState(false);

  useEffect(() => {
    if (!isAdEligiblePath(pathname)) {
      setAllowLoad(false);
      return;
    }

    const robotsMeta = document.querySelector('meta[name="robots"]');
    const robotsContent = robotsMeta?.getAttribute("content")?.toLowerCase() || "";
    const disabledContainer = document.querySelector('[data-adsense-disabled="true"]');
    if (robotsContent.includes("noindex") || disabledContainer) {
      setAllowLoad(false);
      return;
    }

    setAllowLoad(true);
  }, [pathname]);

  if (!allowLoad) return null;

  return (
    <Script
      id="paperino-adsense"
      src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT_ID}`}
      strategy="afterInteractive"
      crossOrigin="anonymous"
    />
  );
}
