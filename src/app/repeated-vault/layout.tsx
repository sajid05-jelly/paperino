import type { Metadata } from "next";
import { getAbsoluteUrl } from "@/lib/siteConfig";

export const metadata: Metadata = {
  title: "4x Repeated Question Vault | Exam Preparation",
  description:
    "Access frequency-ranked Part B & Part C repeated exam questions across 34+ SRM University subjects in clean study format on Paperino.",
  robots: {
    index: true,
    follow: true,
  },
  alternates: {
    canonical: getAbsoluteUrl("/repeated-vault"),
  },
};

export default function RepeatedVaultLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}