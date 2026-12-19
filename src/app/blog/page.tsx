import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, Calendar, Clock, ArrowRight } from "lucide-react";
import { SITE_CONFIG } from "@/lib/siteConfig";
import { ALL_BLOG_POSTS_META } from "@/lib/blogArticlesData";

export const metadata: Metadata = {
  title: "Engineering Blog & Study Guides",
  description: "Comprehensive guides, exam preparation tips, GPA scoring strategies, and study materials for engineering students at SRM University.",
  alternates: {
    canonical: `${SITE_CONFIG.baseUrl}/blog`,
  },
};

const BLOG_POSTS = ALL_BLOG_POSTS_META;

export default function BlogIndexPage() {
  return (
    <div className="min-h-screen bg-transparent text-[#111827] relative overflow-hidden py-14 sm:py-20 px-4 sm:px-8 lg:px-12 selection:bg-[#F0F4F2] selection:text-[#1E3A2F]">
      <div className="max-w-5xl mx-auto relative z-10">
        {/* Header */}
        <div className="text-center mb-14 animate-in fade-in slide-in-from-bottom-5 duration-500">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#52525B] mb-3.5">
            Academic Knowledge Base
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl md:text-6xl text-[#111827] tracking-tight mb-4 leading-tight">
            Engineering Insights &amp;{" "}
            <span className="italic inline-block pr-1.5 bg-[linear-gradient(120deg,#A67C00_0%,#E3B92B_32%,#F7D959_50%,#C89A0E_68%,#E8C33C_86%,#997000_100%)] bg-clip-text text-transparent">
              Study Guides
            </span>
          </h1>
          <p className="text-sm sm:text-base text-[#52525B] max-w-2xl mx-auto leading-relaxed">
            Practical strategies, exam roadmaps, and career insights designed to help engineering students excel at SRM University.
          </p>
        </div>

        {/* Blog Posts Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
          {BLOG_POSTS.map((post) => (
            <Link
              key={post.slug}
              href={`/blog/${post.slug}`}
              className="alpine-feature-card p-7 rounded-2xl border border-[#E5E7EB] hover:border-[#1E3A2F] hover:ring-1 hover:ring-[#1E3A2F]/20 bg-[#FFFFFF] transition-all duration-200 flex flex-col justify-between group shadow-xs"
            >
              <div>
                <div className="flex items-center justify-between gap-3 mb-4">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#1E3A2F] bg-[#F0F4F2] border border-[#1E3A2F]/15 px-2.5 py-0.5 rounded">
                    {post.category}
                  </span>
                  <div className="flex items-center gap-3 text-xs text-[#52525B]">
                    <span className="flex items-center gap-1">
                      <Clock size={12} className="text-[#1E3A2F]" /> {post.readTime}
                    </span>
                  </div>
                </div>

                <h2 className="text-xl font-semibold text-[#111827] group-hover:text-[#1E3A2F] transition-colors line-clamp-2 mb-3 tracking-tight">
                  {post.title}
                </h2>
                <p className="text-sm text-[#52525B] line-clamp-3 leading-relaxed mb-6">
                  {post.summary}
                </p>
              </div>

              <div className="pt-4 border-t border-[#E5E7EB] flex items-center justify-between">
                <span className="text-xs text-[#52525B] flex items-center gap-1.5">
                  <Calendar size={13} /> {post.date}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E3A2F] group-hover:text-[#B8890D] group-hover:translate-x-0.5 transition-all">
                  <span>Read Article</span>
                  <ArrowRight size={14} />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}