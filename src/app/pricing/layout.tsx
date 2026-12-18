import type { Metadata } from "next";
import { getAbsoluteUrl } from "@/lib/siteConfig";

export const metadata: Metadata = {
  title: "Student Plans & Pricing",
  description:
    "Download all SRM University study materials, GPA/CGPA calculator, and Paperino Updates for ₹0 free, or unlock unlimited study tools with Paperino Premium.",
  robots: {
    index: true,
    follow: true,
  },
  alternates: {
    canonical: getAbsoluteUrl("/pricing"),
  },
};

export default function PricingLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}