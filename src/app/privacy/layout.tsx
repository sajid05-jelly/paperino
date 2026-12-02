import { Metadata } from 'next';
import { getAbsoluteUrl } from '@/lib/siteConfig';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: "Privacy policy and data handling practices for Paperino.",
  alternates: {
    canonical: getAbsoluteUrl('/privacy'),
  }
};

export default function PrivacyLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
