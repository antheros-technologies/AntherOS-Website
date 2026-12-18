import { Link, useLocation } from 'react-router-dom';
import {
  ArchiveIcon,
  DownloadIcon,
  HeartIcon,
  HomeIcon,
  UsersIcon,
} from '../ui/icons';

const DOCK_LINKS = [
  {
    label: 'Home',
    to: '/',
    Icon: HomeIcon,
    isActive: (pathname: string, hash: string) =>
      pathname === '/' && hash !== '#download',
  },
  {
    label: 'Download',
    to: '/#download',
    Icon: DownloadIcon,
    isActive: (pathname: string, hash: string) =>
      pathname === '/' && hash === '#download',
  },
  {
    label: 'Releases',
    to: '/releases',
    Icon: ArchiveIcon,
    isActive: (pathname: string, _hash: string) => pathname === '/releases',
  },
  {
    label: 'Team',
    to: '/contributors',
    Icon: UsersIcon,
    isActive: (pathname: string, _hash: string) => pathname === '/contributors',
  },
  {
    label: 'Donate',
    to: '/donate',
    Icon: HeartIcon,
    isActive: (pathname: string, _hash: string) => pathname === '/donate',
  },
] as const;

/**
 * Thumb-friendly quick navigation bar for phones and small tablets.
 * Hidden from lg upward, where the full navbar links take over.
 */
export default function MobileDock() {
  const location = useLocation();

  return (
    <nav aria-label="Quick navigation" className="mobile-dock lg:hidden">
      <div className="mobile-dock__bar">
        {DOCK_LINKS.map(({ label, to, Icon, isActive }) => {
          const active = isActive(location.pathname, location.hash);
          return (
            <Link
              key={to}
              to={to}
              className={`mobile-dock__item${active ? ' is-active' : ''}`}
              aria-current={active ? 'page' : undefined}
            >
              <span className="mobile-dock__icon">
                <Icon className="h-[18px] w-[18px]" />
              </span>
              <span className="mobile-dock__label">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
