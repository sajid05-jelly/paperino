"use client";

export default function ThemeSelector() {
  return (
    <>
      {/* ── Desktop View Left Sidebar (Hidden on mobile and tablet) ── */}
      <div className="desktop-only-sidebar fixed top-1/2 left-0 -translate-y-1/2 z-[9800] flex flex-col gap-[10px]" style={{ maxWidth: '48px' }}>
        {/* WhatsApp Community Button */}
        <a
          href="https://chat.whatsapp.com/BAu2CuzzE5JC0DPgzgsz6M"
          target="_blank"
          rel="noopener noreferrer"
          title="Join WhatsApp Community"
          className="group relative bg-[#FFFFFF]/95 backdrop-blur-md border border-[#E5E7EB] border-l-0 rounded-r-xl sm:rounded-r-2xl flex items-center justify-center transition-all duration-300 shadow-sm hover:border-[#0F0F0F] hover:bg-[#F4F4F5] w-[38px] h-[38px] sm:w-[44px] sm:h-[44px] md:w-[48px] md:h-[48px] overflow-visible"
        >
          <svg viewBox="0 0 24 24" className="w-4 h-4 sm:w-5 sm:h-5 group-hover:scale-110 transition-all duration-300" aria-hidden="true">
            <defs>
              <linearGradient id="waMetallicBlack" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" style={{ stopColor: "var(--social-stop-1, #3F3F46)" }} />
                <stop offset="45%" style={{ stopColor: "var(--social-stop-2, #111113)" }} />
                <stop offset="70%" style={{ stopColor: "var(--social-stop-3, #27272A)" }} />
                <stop offset="100%" style={{ stopColor: "var(--social-stop-4, #09090B)" }} />
              </linearGradient>
            </defs>
            <path fill="url(#waMetallicBlack)" d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
          </svg>
          <span className="hidden sm:block absolute left-full ml-3 px-2.5 py-1 rounded-lg bg-[#111827] text-white text-xs font-medium whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none shadow-sm z-[9901]">
            Join WhatsApp Community
          </span>
        </a>

        {/* Instagram Button */}
        <a
          href="https://www.instagram.com/paperino_site?lqvp=MWs4MXFpYzQydGw5MQ%3D%3D&utm_source=qr"
          target="_blank"
          rel="noopener noreferrer"
          title="Follow on Instagram"
          className="group relative bg-[#FFFFFF]/95 backdrop-blur-md border border-[#E5E7EB] border-l-0 rounded-r-xl sm:rounded-r-2xl flex items-center justify-center transition-all duration-300 shadow-sm hover:border-[#0F0F0F] hover:bg-[#F4F4F5] w-[38px] h-[38px] sm:w-[44px] sm:h-[44px] md:w-[48px] md:h-[48px] overflow-visible"
        >
          <svg viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4 sm:w-5 sm:h-5 group-hover:scale-110 transition-all duration-300" aria-hidden="true">
            <defs>
              <linearGradient id="igMetallicBlack" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" style={{ stopColor: "var(--social-stop-1, #3F3F46)" }} />
                <stop offset="45%" style={{ stopColor: "var(--social-stop-2, #111113)" }} />
                <stop offset="70%" style={{ stopColor: "var(--social-stop-3, #27272A)" }} />
                <stop offset="100%" style={{ stopColor: "var(--social-stop-4, #09090B)" }} />
              </linearGradient>
            </defs>
            <rect x="2" y="2" width="20" height="20" rx="5" ry="5" stroke="url(#igMetallicBlack)" />
            <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" stroke="url(#igMetallicBlack)" />
            <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" strokeWidth="2.5" stroke="url(#igMetallicBlack)" />
          </svg>
          <span className="hidden sm:block absolute left-full ml-3 px-2.5 py-1 rounded-lg bg-[#111827] text-white text-xs font-medium whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none shadow-sm z-[9901]">
            Follow on Instagram
          </span>
        </a>
      </div>
    </>
  );
}