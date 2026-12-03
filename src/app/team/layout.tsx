import { Metadata } from 'next';
import { getAbsoluteUrl } from '@/lib/siteConfig';

export const metadata: Metadata = {
  title: 'Top Contributors & Team',
  description: 'Meet the student contributors and academic team helping maintain notes, PYQs, and study materials on Paperino.',
  alternates: {
    canonical: getAbsoluteUrl('/team'),
  },
};

export default function TeamLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
