import type { Metadata } from "next";
import { getAbsoluteUrl } from "@/lib/siteConfig";

export const metadata: Metadata = {
  title: "Exam Emergency Revision Mode",
  description: "Last-minute crash course notes, important units, and focused exam revision packets on Paperino.",
  robots: {
    index: false,
    follow: true,
  },
  alternates: {
    canonical: getAbsoluteUrl("/exam-emergency"),
  },
};

export default function ExamEmergencyLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}