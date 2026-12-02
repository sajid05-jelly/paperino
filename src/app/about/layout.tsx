import { Metadata } from 'next';
import { getAbsoluteUrl } from '@/lib/siteConfig';

export const metadata: Metadata = {
  title: 'About Us',
  description: 'Learn about Paperino, a student-built academic platform for SRM Institute of Science and Technology providing notes, PYQs, GPA calculators, and AI tools.',
  alternates: {
    canonical: getAbsoluteUrl('/about'),
  },
};

export default function AboutLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
