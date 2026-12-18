import { Metadata } from 'next';
import { getAbsoluteUrl } from '@/lib/siteConfig';

export const metadata: Metadata = {
  title: 'PYQ Predictor & AI Analysis',
  description: "Upload past question papers and let AI analyze patterns, predict important topics, and generate study guides.",
  robots: {
    index: false,
    follow: true,
  },
  alternates: {
    canonical: getAbsoluteUrl('/pyq'),
  }
};

export default function PyqLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}