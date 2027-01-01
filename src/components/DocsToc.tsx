import { useEffect, useState } from 'react';

export interface DocsTocItem {
  id: string;
  label: string;
}

/**
 * Sticky "on this page" bar with scroll-spy highlighting for the install
 * guide. Links are native hash anchors so they remain useful without JS.
 */
export default function DocsToc({ items }: { items: DocsTocItem[] }) {
  const [active, setActive] = useState(items[0]?.id ?? '');

  useEffect(() => {
    let raf = 0;

    const update = () => {
      raf = 0;
      const doc = document.documentElement;
      const atBottom = window.innerHeight + window.scrollY >= doc.scrollHeight - 8;
      if (atBottom) {
        setActive(items[items.length - 1]?.id ?? '');
        return;
      }
      let current = items[0]?.id ?? '';
      for (const item of items) {
        const el = document.getElementById(item.id);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= 176) current = item.id;
      }
      setActive((prev) => (prev === current ? prev : current));
    };

    const schedule = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [items]);

  return (
    <nav
      aria-label="On this page"
      data-docs-toc
      className="no-print sticky top-[4.1rem] z-30 -mx-4 mb-8 border-y border-neutral-800/80 bg-[#030710]/90 px-4 py-2 backdrop-blur-md sm:-mx-6 sm:px-6"
    >
      <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
        <span className="mono-text shrink-0 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
          On this page
        </span>
        {items.map((item) => {
          const isActive = active === item.id;
          return (
            <a
              key={item.id}
              href={`#${item.id}`}
              aria-current={isActive ? 'location' : undefined}
              data-docs-toc-link={item.id}
              className={`shrink-0 rounded-full border px-2.5 py-1 mono-text text-[10px] font-semibold uppercase tracking-[0.1em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                isActive
                  ? 'border-cyan-400/60 bg-cyan-400/10 text-cyan-100'
                  : 'border-neutral-800 bg-neutral-950/50 text-slate-400 hover:border-cyan-400/40 hover:text-cyan-200'
              }`}
            >
              {item.label}
            </a>
          );
        })}
      </div>
    </nav>
  );
}
