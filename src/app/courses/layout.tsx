import { Metadata } from 'next';
import { getAbsoluteUrl } from '@/lib/siteConfig';

export const metadata: Metadata = {
  title: 'All Subjects & Study Materials',
  description: 'Browse and search SRM semester-wise subjects, previous year question papers (PYQs), notes, and lab manuals on Paperino.',
  alternates: {
    canonical: getAbsoluteUrl('/courses'),
  },
};

export default function CoursesLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
