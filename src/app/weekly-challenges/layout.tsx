import { Metadata } from 'next';
import { getAbsoluteUrl } from '@/lib/siteConfig';

export const metadata: Metadata = {
  title: 'Weekly Coding & Logic Challenges',
  description: 'Sharpen your problem-solving speed with weekly coding, typing, memory, and logic challenges on Paperino.',
  alternates: {
    canonical: getAbsoluteUrl('/weekly-challenges'),
  },
};

export default function WeeklyChallengesLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
