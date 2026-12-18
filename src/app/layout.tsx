import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans, Geist_Mono } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { AuthProvider } from "@/context/AuthContext";
import { NotificationProvider } from "@/context/NotificationContext";
import { BadgeProvider } from "@/context/BadgeContext";
import { SubjectsProvider } from "@/context/SubjectsContext";
import { AdsProvider } from "@/context/AdsContext";
import { PlanGateProvider } from "@/context/PlanGateContext";
import GoogleAnalytics from "@/components/GoogleAnalytics";
import RouteTracker from "@/components/RouteTracker";
import { ToastProvider } from "@/components/Toast";
import MaintenanceBanner from "@/components/MaintenanceBanner";
import ErrorSniffer from "@/components/ErrorSniffer";
import MaintenanceGuard from "@/components/MaintenanceGuard";
import BlaRuntimeDefense from "@/components/BlaRuntimeDefense";
import { Suspense } from "react";
import dynamic from "next/dynamic";
import Script from "next/script";
import DeferredFloatingWidgets from "@/components/DeferredFloatingWidgets";

const PlanUpgradeModal = dynamic(() => import("@/components/PlanUpgradeModal"));

const inter = Inter({
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  weight: ["600", "700", "800"],
  style: ["normal", "italic"],
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FAFAFA' },
    { media: '(prefers-color-scheme: dark)', color: '#FAFAFA' },
  ],
  colorScheme: 'light',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export const metadata: Metadata = {
  title: { default: 'Paperino – SRM Study Hub', template: '%s | Paperino' },
  description:
    'Access semester-wise study materials, PYQ predictor, ATS analyzer, GPA calculator and more. Built for SRM students.',
  keywords: [
    'SRM',
    'SRM PYQs',
    'SRM 2026 paper',
    'SRM 2026 regulation',
    'SRM previous year question papers',
    'SRM study materials',
    'SRM notes PDF',
    'SRM BTech notes',
    'SRM question bank',
    'SRM lab manuals',
    'SRM semester question papers',
    'SRMIST study hub',
    'SRM repeated questions',
    'SRM 2021 regulation',
    'Paperino SRM',
    'question papers',
    'GPA calculator',
    'ATS',
    'PYQ',
    'SRM University',
    'Paperino',
  ],
  authors: [{ name: 'S. Mohamed Sajid' }],
  creator: 'Paperino Team',
  metadataBase: new URL('https://www.paperino.site'),
  verification: {
    google: 'google4d1ef317bb669c0f',
  },
  other: {
    'google-adsense-account': 'ca-pub-7388792038614675',
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: 'https://www.paperino.site',
    title: 'Paperino – SRM Study Hub',
    description:
      'Access semester-wise study materials, PYQ predictor, ATS analyzer, GPA calculator and more. Built for SRM students.',
    siteName: 'Paperino',
    images: [{ url: '/og-image.png?v=2', width: 1200, height: 630, alt: 'Paperino Logo' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Paperino – SRM Study Hub',
    description: 'Smart academic tools for SRM students.',
    images: ['/og-image.png?v=2'],
  },
  manifest: '/manifest.json',
  appleWebApp: { capable: true, statusBarStyle: 'black-translucent', title: 'Paperino' },
  icons: {
    icon: [
      { url: '/favicon.ico?v=2', sizes: 'any' },
      { url: '/icon.png?v=2', type: 'image/png', sizes: '32x32' },
      { url: '/logo-simple.png?v=2', type: 'image/png', sizes: '192x192' },
    ],
    shortcut: '/favicon.ico?v=2',
    apple: [
      { url: '/apple-touch-icon.png?v=2', sizes: '180x180', type: 'image/png' },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${plusJakarta.variable} ${geistMono.variable} h-full antialiased`} suppressHydrationWarning style={{ overflowX: 'clip', maxWidth: '100%', width: '100%' }}>
      <head suppressHydrationWarning>
        <meta name="color-scheme" content="light" />
        <meta name="theme-color" content="#FAFAFA" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        {/* Google AdSense verification & Auto Ads script in <head> */}
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7388792038614675"
          crossOrigin="anonymous"
          suppressHydrationWarning
        />
        <script
          id="paperino-theme-init"
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: `
            (function() {
              try {
                document.documentElement.classList.remove('dark');
                document.documentElement.removeAttribute('data-theme');
                var night = localStorage.getItem('paperino_night_mode') === '1';
                document.documentElement.classList.toggle('night-mode', night);
                try { localStorage.removeItem('paperino_skin'); localStorage.removeItem('paperino-theme'); } catch (e) {}
              } catch (e) {}
            })();
          ` }}
        />
      </head>
      <body className="min-h-full flex flex-col font-sans bg-[#EEF1EB] text-[#111827] selection:bg-[#F0F4F2] selection:text-[#1E3A2F] overflow-x-hidden w-full max-w-full" suppressHydrationWarning style={{ overflowX: 'clip' }}>
        {/* Global Minimal Architectural Editorial Canvas */}
        <div aria-hidden="true" className="paperino-minimal-backdrop fixed inset-0 pointer-events-none z-0" />

        {/* GA4 - loads after hydration, never blocks render */}
        <GoogleAnalytics />
        <ErrorSniffer />
        <BlaRuntimeDefense />

        <ToastProvider>
            <AuthProvider>
              <PlanGateProvider>
              <NotificationProvider>
                <BadgeProvider>
                  <SubjectsProvider>
                    <AdsProvider>

                    {/* Route change tracker */}
                    <Suspense fallback={null}>
                      <RouteTracker />
                    </Suspense>

                    {/* Maintenance banner - sits above navbar, reads from Firestore */}
                    <MaintenanceBanner />

                    <MaintenanceGuard>
                      <Navbar />
                      <main className="flex-1 flex flex-col relative z-20 pb-8 md:pb-12 overflow-x-hidden w-full max-w-full">
                        {children}
                      </main>
                      <Footer />

                      {/* Deferred floating global elements (post-idle hydration) */}
                      <DeferredFloatingWidgets />
                    </MaintenanceGuard>

                    {/* Global Plan Upgrade Modal */}
                    <PlanUpgradeModal />

                    </AdsProvider>
                  </SubjectsProvider>
                </BadgeProvider>
              </NotificationProvider>
              </PlanGateProvider>
            </AuthProvider>
        </ToastProvider>

      </body>
    </html>
  );
}

