import { Metadata } from 'next';
import { getAbsoluteUrl } from '@/lib/siteConfig';

export const metadata: Metadata = {
  title: 'GitHub Intelligence – Developer Portfolio Analyzer',
  description: 'Analyze public GitHub profiles for project depth, documentation quality, engineering practices, and technical skill breakdown.',
  robots: {
    index: false,
    follow: true,
  },
  alternates: {
    canonical: getAbsoluteUrl('/github-intelligence'),
  },
};

export default function GithubIntelligenceLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}