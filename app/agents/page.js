'use client';

import { useRouter } from 'next/navigation';

const CATEGORIES = [
  {
    id: 'mailbox',
    name: 'Mailbox Agents',
    desc: 'Create, delete, and manage email mailboxes across domains and providers.',
    icon: '📧',
    href: '/agents/mailbox',
    color: '#10b981',
    agentCount: 1,
    tags: ['Gandi.net'],
  },
];

export default function AgentStudioPage() {
  const router = useRouter();

  return (
    <div className="as-body">
      <div className="as-header">
        <div className="as-header-text">
          <h1 className="as-title">Agent Studio</h1>
          <p className="as-subtitle">Pick a category to start automating.</p>
        </div>
        <div className="as-header-stat">
          <span className="as-header-stat-num">{CATEGORIES.length}</span>
          <span className="as-header-stat-label">Categories</span>
        </div>
      </div>

      <div className="as-grid">
        {CATEGORIES.map((cat) => (
          <div
            key={cat.id}
            className="as-card as-card-folder"
            style={{ '--agent-accent': cat.color }}
            onClick={() => router.push(cat.href)}
          >
            <div className="as-card-glow" />
            <div className="as-card-top">
              <div className="as-card-icon">{cat.icon}</div>
              <span className="as-card-count">
                {cat.agentCount} agent{cat.agentCount !== 1 ? 's' : ''}
              </span>
            </div>
            <h2 className="as-card-name">{cat.name}</h2>
            <p className="as-card-desc">{cat.desc}</p>
            <div className="as-card-includes">
              {cat.tags.map((t) => (
                <span key={t} className="as-card-tag">{t}</span>
              ))}
            </div>
            <span className="as-card-cta">Open →</span>
          </div>
        ))}

        <div className="as-card as-card-soon">
          <div className="as-card-top">
            <div className="as-card-icon">⚡</div>
          </div>
          <h2 className="as-card-name">More categories</h2>
          <p className="as-card-desc">New agent categories appear here as workflows grow.</p>
          <span className="as-card-soon-badge">Coming soon</span>
        </div>
      </div>
    </div>
  );
}
