"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

const FloatingFeedback = dynamic(() => import("@/components/FloatingFeedback"), { ssr: false });
const ThemeSelector = dynamic(() => import("@/components/ThemeSelector"), { ssr: false });
const BackToTop = dynamic(() => import("@/components/BackToTop"), { ssr: false });
const CookieConsent = dynamic(() => import("@/components/CookieConsent"), { ssr: false });
const FreeLaunchAnnouncement = dynamic(() => import("@/components/FreeLaunchAnnouncement"), { ssr: false });
const ChristmasDecorations = dynamic(() => import("@/components/ChristmasDecorations"), { ssr: false });

/**
 * Defers non-critical floating widgets until after initial paint/idle so main-thread
 * hydration and First Input Delay stay snappy.
 */
export default function DeferredFloatingWidgets() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (typeof win.requestIdleCallback === "function") {
      const id = win.requestIdleCallback(() => setReady(true), { timeout: 600 });
      return () => win.cancelIdleCallback?.(id);
    }
    const timer = setTimeout(() => setReady(true), 250);
    return () => clearTimeout(timer);
  }, []);

  if (!ready) return null;

  return (
    <>
      <ChristmasDecorations />
      <FloatingFeedback />
      <ThemeSelector />
      <BackToTop />
      <CookieConsent />
      <FreeLaunchAnnouncement />
    </>
  );
}
