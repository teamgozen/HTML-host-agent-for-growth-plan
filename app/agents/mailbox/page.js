'use client';

import { useRouter } from 'next/navigation';

const MAILBOX_AGENTS = [
  {
    id: 'gandi-net',
    name: 'Gandi.net',
    desc: 'Create & delete mailboxes across domains via the Gandi API.',
    icon: '📧',
    href: '/agents/mailbox/gandi-net',
    color: '#10b981',
    provider: 'Gandi',
    capabilities: ['Create', 'Delete', 'List'],
  },
];

const UPCOMING = [
  { icon: '✉️', name: 'Google Workspace', desc: 'Gmail mailbox management via Admin SDK' },
  { icon: '📬', name: 'Zoho Mail', desc: 'Zoho mailbox provisioning & cleanup' },
];

export default function MailboxAgentsPage() {
  const router = useRouter();

  return (
    <div className="as-body">
      <div className="as-header">
        <div className="as-header-text">
          <h1 className="as-title">Mailbox Agents</h1>
          <p className="as-subtitle">Email providers & bulk mailbox operations.</p>
        </div>
        <div className="as-header-stat">
          <span className="as-header-stat-num">{MAILBOX_AGENTS.length}</span>
          <span className="as-header-stat-label">Active</span>
        </div>
      </div>

      <div className="as-grid">
        {MAILBOX_AGENTS.map((agent) => (
          <div
            key={agent.id}
            className="as-card as-card-folder"
            style={{ '--agent-accent': agent.color }}
            onClick={() => router.push(agent.href)}
          >
            <div className="as-card-glow" />
            <div className="as-card-top">
              <div className="as-card-icon">{agent.icon}</div>
              <span className="as-card-count">{agent.provider}</span>
            </div>
            <h2 className="as-card-name">{agent.name}</h2>
            <p className="as-card-desc">{agent.desc}</p>
            <div className="as-card-includes">
              {agent.capabilities.map((c) => (
                <span key={c} className="as-card-tag">{c}</span>
              ))}
            </div>
            <span className="as-card-cta">Open →</span>
          </div>
        ))}
      </div>

      <div className="as-upcoming">
        <div className="as-upcoming-head">Upcoming</div>
        <div className="as-upcoming-grid">
          {UPCOMING.map((u) => (
            <div key={u.name} className="as-upcoming-item">
              <span className="as-upcoming-icon">{u.icon}</span>
              <div>
                <div className="as-upcoming-name">{u.name}</div>
                <div className="as-upcoming-desc">{u.desc}</div>
              </div>
              <span className="as-upcoming-soon">Soon</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
