import { Metadata } from "next";
import { getAbsoluteUrl } from "@/lib/siteConfig";

export const metadata: Metadata = {
  title: "Santa's Sleigh Flight: The 5-Gate Brain Sprint | Weekly Challenges",
  description: "Holiday 5-gate IQ sprint challenge on Paperino.",
  robots: {
    index: false,
    follow: false,
  },
  alternates: {
    canonical: getAbsoluteUrl("/weekly-challenges"),
  },
};

export default function WeeklyChallengesLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
