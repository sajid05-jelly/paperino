export default function SubjectPageSkeleton() {
  return (
    <div className="alpine-subject-root w-full min-h-screen bg-transparent text-[#111827] py-12 relative overflow-hidden">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 animate-pulse">
        {/* Top Back Button Skeleton */}
        <div className="flex items-center justify-between gap-4 mb-8">
          <div className="h-9 w-36 rounded-lg bg-[#FFFFFF] border border-[#E5E7EB]" />
        </div>

        {/* Header Skeleton */}
        <div className="mb-10 space-y-3">
          <div className="h-3.5 w-52 rounded bg-[#1E3A2F]/15" />
          <div className="h-10 sm:h-12 w-3/4 max-w-xl rounded-xl bg-[#111827]/10" />
          <div className="h-4 w-full max-w-2xl rounded bg-[#52525B]/15" />
        </div>

        {/* 3-Column Section Skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="vision-glass p-6 rounded-2xl border border-[#142921] min-h-[300px] flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-6">
                  <div className="h-6 w-36 bg-white/15 rounded-lg" />
                  <div className="h-6 w-16 bg-white/10 rounded-lg" />
                </div>
                <div className="space-y-3">
                  <div className="h-12 bg-white/10 rounded-xl border border-white/10" />
                  <div className="h-12 bg-white/10 rounded-xl border border-white/10" />
                  <div className="h-12 bg-white/10 rounded-xl border border-white/10" />
                </div>
              </div>
              <div className="h-9 bg-white/10 rounded-xl mt-4" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
