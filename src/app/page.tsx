import type { Metadata } from "next";
import { SITE_CONFIG } from "@/lib/siteConfig";
import HomeClient from "@/components/HomeClient";

export const metadata: Metadata = {
  title: "Paperino – SRM University Study Hub",
  description:
    "Access free semester-wise study materials, previous year question papers (PYQs), GPA/CGPA calculator, repeated questions vault, and campus tools on Paperino.",
  robots: {
    index: true,
    follow: true,
  },
  alternates: {
    canonical: SITE_CONFIG.baseUrl,
  },
};

export default function HomePage() {
  return <HomeClient />;
}