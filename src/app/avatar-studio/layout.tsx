import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Avatar Frame Studio",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AvatarStudioLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}