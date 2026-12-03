import { Metadata } from 'next';
import { getAbsoluteUrl } from '@/lib/siteConfig';

export const metadata: Metadata = {
  title: 'SRM GPA & CGPA Calculator',
  description: 'Calculate your semester GPA and cumulative CGPA accurately for SRM University courses using credit-weighted grade points.',
  alternates: {
    canonical: getAbsoluteUrl('/gpa'),
  },
};

export default function GpaLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
