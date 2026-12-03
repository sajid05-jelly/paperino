import { Metadata } from 'next';
import { getAbsoluteUrl } from '@/lib/siteConfig';

export const metadata: Metadata = {
  title: 'Paperino Pulse – Campus Updates, Hackathons & Internships',
  description: 'Stay updated on verified hackathons, technical workshops, placement drives, and internship announcements for SRM students.',
  alternates: {
    canonical: getAbsoluteUrl('/pulse'),
  },
};

export default function PulseLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
