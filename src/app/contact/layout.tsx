import { Metadata } from 'next';
import { getAbsoluteUrl } from '@/lib/siteConfig';

export const metadata: Metadata = {
  title: 'Contact Us',
  description: 'Contact the Paperino team for academic material requests, bug reports, feedback, privacy inquiries, or general support.',
  alternates: {
    canonical: getAbsoluteUrl('/contact'),
  },
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
