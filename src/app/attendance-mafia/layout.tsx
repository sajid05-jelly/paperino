import type { Metadata } from "next";
import { getAbsoluteUrl } from "@/lib/siteConfig";

export const metadata: Metadata = {
  title: "Attendance Shield Calculator (75% Rule)",
  description:
    "Calculate how many classes you can skip or must attend to stay safely above the 75% university attendance requirement on Paperino.",
  robots: {
    index: true,
    follow: true,
  },
  alternates: {
    canonical: getAbsoluteUrl("/attendance-mafia"),
  },
};

export default function AttendanceShieldLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}