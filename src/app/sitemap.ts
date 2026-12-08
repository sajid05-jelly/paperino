import { MetadataRoute } from 'next';
import { getStaticUnifiedData } from '@/lib/unifiedSubjectData';
import { getSubjectSeoPath } from '@/lib/seoUtils';
import { SITE_CONFIG, getAbsoluteUrl } from '@/lib/siteConfig';
import { NEW_BLOG_ARTICLES } from '@/lib/blogArticlesData';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: SITE_CONFIG.baseUrl,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 1.0,
    },
    {
      url: getAbsoluteUrl('/courses'),
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.95,
    },
    {
      url: getAbsoluteUrl('/about'),
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: getAbsoluteUrl('/contact'),
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: getAbsoluteUrl('/pyq'),
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: getAbsoluteUrl('/ats'),
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: getAbsoluteUrl('/gpa'),
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: getAbsoluteUrl('/grades'),
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: getAbsoluteUrl('/team'),
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: getAbsoluteUrl('/career-dna'),
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: getAbsoluteUrl('/github-intelligence'),
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: getAbsoluteUrl('/privacy'),
      lastModified: new Date(),
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: getAbsoluteUrl('/terms'),
      lastModified: new Date(),
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: getAbsoluteUrl('/disclaimer'),
      lastModified: new Date(),
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: getAbsoluteUrl('/blog'),
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: getAbsoluteUrl('/blog/paperino-srm-study-hub'),
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.85,
    },
    {
      url: getAbsoluteUrl('/blog/how-to-score-9-cgpa-in-srm'),
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.85,
    },
    {
      url: getAbsoluteUrl('/blog/engineering-exam-pyq-preparation-guide'),
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.85,
    },
    {
      url: getAbsoluteUrl('/blog/mastering-ats-resumes-for-campus-placements'),
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.85,
    },
    ...Object.keys(NEW_BLOG_ARTICLES).map((slug) => ({
      url: getAbsoluteUrl(`/blog/${slug}`),
      lastModified: new Date(),
      changeFrequency: 'monthly' as const,
      priority: 0.85,
    })),
  ];

  // Fetch all unified courses, semesters, and subjects (100% Static Catalog Fallback: Zero Reads)
  const { departments, subjects } = getStaticUnifiedData();

  // Helper to format lastModified safely from Firestore timestamp, number, or Date
  const parseLastModified = (rawTs: any): Date => {
    if (!rawTs) return new Date();
    if (typeof rawTs.toDate === "function") return rawTs.toDate();
    if (rawTs instanceof Date) return rawTs;
    if (typeof rawTs === "number" || typeof rawTs === "string") {
      const d = new Date(rawTs);
      if (!isNaN(d.getTime())) return d;
    }
    return new Date();
  };

  // Dynamically generate ALL Canonical Subject URLs across ALL courses & semesters
  // (Course & semester wrapper URLs redirect to /courses, so only canonical 200 OK URLs are listed here)
  const subjectPages: MetadataRoute.Sitemap = [];
  const subjectUrlSet = new Set<string>();

  subjects.forEach((s) => {
    const lastMod = parseLastModified(s.updatedAt || s.createdAt);
    const seoUrl = getAbsoluteUrl(getSubjectSeoPath(s));
    
    if (!subjectUrlSet.has(seoUrl)) {
      subjectUrlSet.add(seoUrl);
      subjectPages.push({
        url: seoUrl,
        lastModified: lastMod,
        changeFrequency: 'weekly',
        priority: 0.9,
      });
    }
  });

  return [...staticPages, ...subjectPages];
}
