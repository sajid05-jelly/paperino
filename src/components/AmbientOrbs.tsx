"use client";

import { useEffect, useState } from "react";

export default function AmbientOrbs() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none z-0" aria-hidden="true">
      {/* Lightweight static radial ambient glows - zero blur filters or blend modes for smooth 60fps scrolling */}
      <div className="sm:hidden absolute inset-0 opacity-45 bg-[radial-gradient(circle_at_15%_20%,rgba(var(--primary-rgb),0.10)_0%,transparent_55%),radial-gradient(circle_at_85%_70%,rgba(var(--secondary-rgb),0.08)_0%,transparent_55%)]" />
      <div className="hidden sm:block absolute inset-0 bg-[radial-gradient(circle_at_10%_12%,rgba(var(--primary-rgb),0.14)_0%,transparent_42%),radial-gradient(circle_at_90%_32%,rgba(var(--secondary-rgb),0.11)_0%,transparent_38%),radial-gradient(circle_at_45%_92%,rgba(var(--primary-rgb),0.09)_0%,transparent_48%)]" />
    </div>
  );
}
