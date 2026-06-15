'use client';

import { Fragment, useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';

const NAV = [
  {
    items: [{ href: '/agents', label: 'Overview', icon: 'grid' }],
  },
  {
    section: 'Mailbox',
    items: [
      { href: '/agents/mailbox', label: 'All agents', icon: 'inbox' },
      { href: '/agents/mailbox/gandi-net', label: 'Gandi.net', icon: 'at', badge: 'Live' },
    ],
  },
];

const CRUMBS = {
  '/agents': ['Overview'],
  '/agents/mailbox': ['Mailbox'],
  '/agents/mailbox/gandi-net': ['Mailbox', 'Gandi.net'],
};

function Icon({ name }) {
  const common = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  };
  switch (name) {
    case 'grid':
      return (
        <svg {...common}>
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
          <rect x="14" y="14" width="7" height="7" rx="1" />
        </svg>
      );
    case 'inbox':
      return (
        <svg {...common}>
          <polyline points="22 12 16 12 14 15 10 15 8 12 2 12" />
          <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
        </svg>
      );
    case 'at':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="4" />
          <path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-3.92 7.94" />
        </svg>
      );
    case 'logout':
      return (
        <svg {...common}>
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <polyline points="16 17 21 12 16 7" />
          <line x1="21" y1="12" x2="9" y2="12" />
        </svg>
      );
    default:
      return null;
  }
}

export default function AgentsLayout({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/auth');
        const data = await res.json();
        if (!data.authenticated || !data.user) {
          window.location.href = '/login';
          return;
        }
        if (data.user.role !== 'admin') {
          router.replace('/documents');
          return;
        }
        setUser(data.user);
        setLoading(false);
      } catch {
        window.location.href = '/login';
      }
    })();
  }, [router]);

  const handleLogout = async () => {
    await fetch('/api/auth', { method: 'DELETE' });
    window.location.href = '/login';
  };

  if (loading) {
    return (
      <div className="as-loading">
        <div className="spinner" />
      </div>
    );
  }

  const crumbs = CRUMBS[pathname] || [];
  const initial = (user?.username || 'A').charAt(0).toUpperCase();

  return (
    <div className="as-shell">
      <aside className="as-sidebar">
        <Link href="/agents" className="as-sb-brand">
          <img className="as-sb-logo" src="/gozen-logo.png" alt="Gozen" />
          <span className="as-sb-brand-text">
            <span className="as-sb-title">Agent Studio</span>
            <span className="as-sb-tag">Automation</span>
          </span>
        </Link>

        <nav className="as-sb-nav">
          {NAV.map((group, gi) => (
            <Fragment key={gi}>
              {group.section && <div className="as-sb-section">{group.section}</div>}
              {group.items.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`as-sb-link${active ? ' active' : ''}`}
                  >
                    <Icon name={item.icon} />
                    <span>{item.label}</span>
                    {item.badge && <span className="as-sb-link-badge">{item.badge}</span>}
                  </Link>
                );
              })}
            </Fragment>
          ))}
        </nav>

        <div className="as-sb-foot">
          <div className="as-sb-avatar">{initial}</div>
          <div className="as-sb-user">
            <div className="as-sb-user-name">{user?.username}</div>
            <div className="as-sb-user-role">{user?.role}</div>
          </div>
          <button className="as-sb-logout" onClick={handleLogout} title="Logout">
            <Icon name="logout" />
          </button>
        </div>
      </aside>

      <div className="as-content">
        <header className="as-topbar">
          <div className="as-crumb">
            <Link href="/agents" className="as-crumb-link">Agent Studio</Link>
            {crumbs.map((c, i) => (
              <Fragment key={c}>
                <span className="as-crumb-sep">/</span>
                <span className={i === crumbs.length - 1 ? 'as-crumb-current' : 'as-crumb-link'}>
                  {c}
                </span>
              </Fragment>
            ))}
          </div>
        </header>
        {children}
      </div>
    </div>
  );
}
