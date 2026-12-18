import { MetadataRoute } from 'next';
import { getAbsoluteUrl } from '@/lib/siteConfig';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: [
          '/',
          '/srm',
          '/srm/*',
          '/courses',
          '/gpa',
          '/grades',
          '/attendance-mafia',
          '/pulse',
          '/pricing',
          '/repeated-vault',
          '/blog',
          '/blog/*',
          '/about',
          '/advertise',
          '/contact',
          '/developer',
          '/privacy',
          '/terms',
          '/disclaimer',
          '/ads.txt',
        ],
        disallow: [
          '/admin',
          '/admin/*',
          '/api/*',
          '/auth/*',
          '/login',
          '/profile',
          '/settings',
          '/contributor',
          '/contributor/*',
          '/avatar-studio',
          '/maintenance',
          '/3d-demo',
          '/weekly-challenges',
        ],
      },
      {
        userAgent: [
          'GPTBot',
          'Bytespider',
          'CCBot',
          'ClaudeBot',
          'AnthropicAI',
          'AhrefsBot',
          'SemrushBot',
          'DotBot',
          'MJ12bot',
          'PetalBot',
          'DataForSeoBot',
        ],
        disallow: ['/'],
      },
    ],
    sitemap: getAbsoluteUrl('/sitemap.xml'),
  };
}