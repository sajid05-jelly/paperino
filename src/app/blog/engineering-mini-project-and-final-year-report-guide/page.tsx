import type { Metadata } from "next";
import BlogArticleLayout from "@/components/BlogArticleLayout";
import { NEW_BLOG_ARTICLES } from "@/lib/blogArticlesData";
import { SITE_CONFIG } from "@/lib/siteConfig";

const article = NEW_BLOG_ARTICLES["engineering-mini-project-and-final-year-report-guide"];

export const metadata: Metadata = {
  title: article.title,
  description: article.description,
  alternates: { canonical: `${SITE_CONFIG.baseUrl}/blog/${article.slug}` },
};

export default function Page() {
  return <BlogArticleLayout article={article} />;
}
