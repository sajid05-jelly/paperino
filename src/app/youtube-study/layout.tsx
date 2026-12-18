import type { Metadata } from "next";
import { getAbsoluteUrl } from "@/lib/siteConfig";

export const metadata: Metadata = {
  title: "YouTube Study Assistant",
  description: "Search focused engineering lecture videos and syllabus tutorials cleanly on Paperino.",
  alternates: {
    canonical: getAbsoluteUrl("/youtube-study"),
  },
};

export default function YoutubeStudyLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}