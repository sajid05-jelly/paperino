import { Metadata } from 'next';
import { getAbsoluteUrl } from '@/lib/siteConfig';

export const metadata: Metadata = {
  title: 'Disclaimer',
  description: 'Academic and legal disclaimer for Paperino regarding community-contributed materials, content accuracy, and AI tools.',
  alternates: {
    canonical: getAbsoluteUrl('/disclaimer'),
  },
};

export default function DisclaimerLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
