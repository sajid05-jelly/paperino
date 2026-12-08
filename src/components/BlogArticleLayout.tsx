import Link from "next/link";
import { ArrowLeft, Calendar, Clock, CheckCircle2, ArrowRight } from "lucide-react";
import type { BlogArticleSpec } from "@/lib/blogArticlesData";

export default function BlogArticleLayout({ article }: { article: BlogArticleSpec }) {
  return (
    <article className="min-h-screen bg-[#05030a] relative overflow-hidden py-20 px-6 sm:px-12 selection:bg-violet-500/30">
      <div className="max-w-3xl mx-auto relative z-10">
        <Link
          href="/blog"
          className="inline-flex items-center gap-2 text-xs font-bold text-violet-400 hover:text-violet-300 transition-colors mb-8 group"
        >
          <ArrowLeft size={14} className="group-hover:-translate-x-1 transition-transform" />
          <span>Back to All Guides</span>
        </Link>

        <div className="mb-8">
          <span className="text-xs font-bold uppercase tracking-wider text-fuchsia-300 bg-fuchsia-500/15 border border-fuchsia-500/30 px-3 py-1 rounded-full">
            {article.category}
          </span>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-white tracking-tight mt-4 mb-4 leading-tight">
            {article.title}
          </h1>
          <div className="flex flex-wrap items-center gap-4 text-xs text-gray-400 border-b border-white/10 pb-6">
            <span className="flex items-center gap-1.5">
              <Calendar size={13} className="text-violet-400" /> {article.date}
            </span>
            <span>•</span>
            <span className="flex items-center gap-1.5">
              <Clock size={13} className="text-violet-400" /> {article.readTime}
            </span>
            <span>•</span>
            <span>By Paperino Academic Team</span>
          </div>
        </div>

        <div className="space-y-8 text-violet-200/80 leading-relaxed text-base sm:text-lg">
          <p>{article.intro}</p>

          {article.sections.map((section, idx) => (
            <section key={idx} className="space-y-4">
              <h2 className="text-2xl font-bold text-white tracking-tight pt-4">
                {section.heading}
              </h2>
              {section.paragraphs.map((p, pIdx) => (
                <p key={pIdx}>{p}</p>
              ))}
              {section.bullets && section.bullets.length > 0 && (
                <ul className="space-y-3 pl-4 border-l-2 border-fuchsia-500/40">
                  {section.bullets.map((b, bIdx) => (
                    <li key={bIdx} className="flex items-start gap-2.5">
                      <CheckCircle2 size={18} className="text-fuchsia-400 shrink-0 mt-1" />
                      <span>
                        <strong className="text-white">{b.label}:</strong> {b.detail}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}

          <div className="glass-panel p-6 rounded-2xl border border-violet-500/30 bg-violet-950/20 my-8">
            <h3 className="text-lg font-bold text-white mb-2">Key Takeaway</h3>
            <p className="text-sm text-violet-200/85 leading-relaxed">{article.keyTakeaway}</p>
          </div>

          {article.relatedLinks.length > 0 && (
            <div className="pt-4 border-t border-white/10 flex flex-wrap gap-3">
              {article.relatedLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-violet-600/20 hover:bg-violet-600/30 border border-violet-500/30 text-violet-200 text-sm font-semibold transition-colors"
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
