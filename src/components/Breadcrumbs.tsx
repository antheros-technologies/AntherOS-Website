import { Link } from 'react-router-dom';
import JsonLd from './JsonLd';
import { breadcrumbJsonLd, type BreadcrumbEntry } from '../lib/structured-data';

/** Accessible breadcrumb trail + matching BreadcrumbList JSON-LD. */
export default function Breadcrumbs({ items }: { items: BreadcrumbEntry[] }) {
  if (items.length === 0) return null;
  return (
    <>
      <JsonLd id="breadcrumbs" data={breadcrumbJsonLd(items)} />
      <nav aria-label="Breadcrumb" className="mb-4">
        <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 list-none p-0 m-0 mono-text text-[10px] uppercase tracking-[0.14em] text-slate-400">
          {items.map((item, index) => {
            const last = index === items.length - 1;
            return (
              <li key={`${item.path}-${index}`} className="inline-flex items-center gap-2">
                {last ? (
                  <span aria-current="page" className="text-cyan-300/90">
                    {item.name}
                  </span>
                ) : (
                  <Link
                    to={item.path}
                    className="text-slate-400 transition-colors hover:text-cyan-200 focus-visible:outline-none focus-visible:text-cyan-200"
                  >
                    {item.name}
                  </Link>
                )}
                {!last && (
                  <span aria-hidden="true" className="text-slate-600">
                    /
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    </>
  );
}
