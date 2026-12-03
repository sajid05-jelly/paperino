import { Metadata } from 'next';
import { getAbsoluteUrl } from '@/lib/siteConfig';

export const metadata: Metadata = {
  title: 'Developer & Creator',
  description: 'Meet the developer behind Paperino, a student-built academic platform for SRM University students.',
  alternates: {
    canonical: getAbsoluteUrl('/developer'),
  },
};

export default function DeveloperLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
