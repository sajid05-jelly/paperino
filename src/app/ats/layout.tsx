import { Metadata } from 'next';
import { getAbsoluteUrl } from '@/lib/siteConfig';

export const metadata: Metadata = {
  title: 'AI ATS Resume Analyzer',
  description: 'Scan your resume against Applicant Tracking Systems (ATS), check keyword alignment, and get actionable placement tips on Paperino.',
  robots: {
    index: false,
    follow: true,
  },
  alternates: {
    canonical: getAbsoluteUrl('/ats'),
  },
};

export default function AtsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}