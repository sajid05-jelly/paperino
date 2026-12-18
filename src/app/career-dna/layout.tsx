import { Metadata } from 'next';
import { getAbsoluteUrl } from '@/lib/siteConfig';

export const metadata: Metadata = {
  title: 'Internship DNA & Readiness Analyzer',
  description: 'Build your Internship DNA on Paperino to analyze engineering skills, GitHub projects, resume depth, and internship readiness.',
  robots: {
    index: false,
    follow: true,
  },
  alternates: {
    canonical: getAbsoluteUrl('/career-dna'),
  },
};

export default function CareerDnaLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}