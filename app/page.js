'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

const FEATURES = [
  {
    id: 'documents',
    name: 'Document Hub',
    desc: 'Host, manage, and track personalized growth plan documents with analytics and team assignment.',
    icon: '📄',
    href: '/documents',
    color: '#4f46e5',
    ready: true,
  },
  {
    id: 'prompts',
    name: 'Prompt Studio',
    desc: 'Create, version, and serve prompts via API. Update prompts for all your products from one place.',
    icon: '⚡',
    href: '/prompts',
    color: '#7c3aed',
    ready: true,
  },
  {
    id: 'agents',
    name: 'Agent Studio',
    desc: 'Build and deploy AI agents with custom workflows, tools, and integrations.',
    icon: '🤖',
    href: '/agents',
    color: '#059669',
    ready: true,
  },
];

export default function HubPage() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/auth');
        const data = await res.json();
        if (data.authenticated && data.user) {
          if (data.user.role !== 'admin') {
            router.replace('/documents');
            return;
          }
          setUser(data.user);
        }
      } catch {}
      setLoading(false);
    })();
  }, [router]);

  const handleLogout = async () => {
    await fetch('/api/auth', { method: 'DELETE' });
    window.location.href = '/login';
  };

  if (loading) {
    return (
      <div className="hub-loading">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div className="hub-wrapper">
      <div className="hub-ambient hub-ambient-1" />
      <div className="hub-ambient hub-ambient-2" />
      <div className="hub-ambient hub-ambient-3" />

      <nav className="hub-nav">
        <div className="nav-brand">
          <img className="nav-logo" src="/gozen-logo.png" alt="Gozen" />
          <div>
            <div className="nav-title">Growth Plan Agent</div>
            <div className="nav-subtitle">Admin Hub</div>
          </div>
        </div>
        <div className="nav-actions">
          {user && (
            <span className="role-badge role-admin">
              🛡️ {user.username}
              <span className="role-tag">admin</span>
            </span>
          )}
          <button className="btn btn-ghost" onClick={handleLogout}>
            🚪 Logout
          </button>
        </div>
      </nav>

      <main className="hub-main">
        <div className="hub-header">
          <h1 className="hub-title">Welcome back, {user?.username || 'Admin'}</h1>
          <p className="hub-subtitle">Choose a tool to get started</p>
        </div>

        <div className="hub-grid">
          {FEATURES.map((f) => (
            <div
              key={f.id}
              className={`hub-card${f.ready ? '' : ' hub-card-disabled'}`}
              style={{ '--card-accent': f.color }}
              onClick={f.ready ? () => router.push(f.href) : undefined}
            >
              <div className="hub-card-glow" />
              <div className="hub-card-icon">{f.icon}</div>
              <h2 className="hub-card-name">{f.name}</h2>
              <p className="hub-card-desc">{f.desc}</p>
              {f.ready ? (
                <span className="hub-card-cta">Open →</span>
              ) : (
                <span className="hub-card-soon">Coming Soon</span>
              )}
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
