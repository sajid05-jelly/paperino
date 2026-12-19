import Link from "next/link";
import { ArrowLeft, Calendar, Clock, CheckCircle2, ArrowRight } from "lucide-react";
import type { BlogArticleSpec } from "@/lib/blogArticlesData";

export default function BlogArticleLayout({ article }: { article: BlogArticleSpec }) {
  return (
    <article className="min-h-screen bg-transparent text-[#111827] relative overflow-hidden py-14 sm:py-20 px-5 sm:px-10 selection:bg-[#F0F4F2] selection:text-[#1E3A2F]">
      <div className="max-w-3xl mx-auto relative z-10">
        <Link
          href="/blog"
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#1E3A2F] hover:text-[#B8890D] transition-colors mb-8 group"
        >
          <ArrowLeft size={14} className="group-hover:-translate-x-1 transition-transform" />
          <span>Back to All Guides</span>
        </Link>

        <div className="mb-8">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#1E3A2F] bg-[#F0F4F2] border border-[#1E3A2F]/15 px-3 py-1 rounded">
            {article.category}
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl text-[#111827] tracking-tight mt-4 mb-4 leading-tight">
            {article.title}
          </h1>
          <div className="flex flex-wrap items-center gap-4 text-xs text-[#52525B] border-b border-[#E5E7EB] pb-6">
            <span className="flex items-center gap-1.5">
              <Calendar size={13} className="text-[#1E3A2F]" /> {article.date}
            </span>
            <span>•</span>
            <span className="flex items-center gap-1.5">
              <Clock size={13} className="text-[#1E3A2F]" /> {article.readTime}
            </span>
            <span>•</span>
            <span>By Paperino Academic Team</span>
          </div>
        </div>

        <div className="space-y-8 text-[#52525B] leading-relaxed text-base sm:text-lg">
          <p>{article.intro}</p>

          {article.sections.map((section, idx) => (
            <section key={idx} className="space-y-4">
              <h2 className="font-serif text-2xl sm:text-3xl text-[#111827] tracking-tight pt-4">
                {section.heading}
              </h2>
              {section.paragraphs.map((p, pIdx) => (
                <p key={pIdx}>{p}</p>
              ))}
              {section.bullets && section.bullets.length > 0 && (
                <ul className="space-y-3 pl-4 border-l-2 border-[#1E3A2F]/25">
                  {section.bullets.map((b, bIdx) => (
                    <li key={bIdx} className="flex items-start gap-2.5">
                      <CheckCircle2 size={18} className="text-[#1E3A2F] shrink-0 mt-1" />
                      <span>
                        <strong className="text-[#111827]">{b.label}:</strong> {b.detail}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}

          <div className="alpine-feature-card p-6 rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs my-8">
            <h3 className="text-lg font-semibold text-[#111827] mb-2">Key Takeaway</h3>
            <p className="text-sm text-[#52525B] leading-relaxed">{article.keyTakeaway}</p>
          </div>

          {article.relatedLinks.length > 0 && (
            <div className="pt-6 border-t border-[#E5E7EB] flex flex-wrap gap-3">
              {article.relatedLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#FFFFFF] hover:border-[#1E3A2F] hover:text-[#B8890D] border border-[#E5E7EB] text-[#111827] text-sm font-medium transition-colors shadow-xs"
                >
                  <span>{link.label}</span>
                  <ArrowRight size={14} />
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}