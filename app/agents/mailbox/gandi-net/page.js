'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

const STATUS_LABEL = {
  created: '✓ Created',
  deleted: '🗑 Deleted',
  already_exists: 'ℹ Exists',
  not_found: '⚠ Not found',
  error: '✕ Error',
};

export default function GandiNetManager() {
  const router = useRouter();
  const [toast, setToast] = useState(null);
  const abortRef = useRef(null);

  const [domains, setDomains] = useState([]);
  const [domainsLoading, setDomainsLoading] = useState(false);
  const [domainSearch, setDomainSearch] = useState('');
  const [showDomainPicker, setShowDomainPicker] = useState(false);
  const [selectedDomain, setSelectedDomain] = useState(null);

  const [mailboxes, setMailboxes] = useState([]);
  const [mailboxesLoading, setMailboxesLoading] = useState(false);
  const [mailboxCount, setMailboxCount] = useState(0);

  const [tab, setTab] = useState('agent');
  const [agentAction, setAgentAction] = useState('create');
  const [agentMailboxNames, setAgentMailboxNames] = useState('');
  const [agentDomainMode, setAgentDomainMode] = useState('select');
  const [agentPastedDomains, setAgentPastedDomains] = useState('');
  const [agentPwOption, setAgentPwOption] = useState('random');
  const [agentPassword, setAgentPassword] = useState('');
  const [agentMailboxType, setAgentMailboxType] = useState('standard');
  const [agentRunning, setAgentRunning] = useState(false);
  const [agentProgress, setAgentProgress] = useState(null);
  const [agentHistory, setAgentHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [templates, setTemplates] = useState([]);
  const [selectedTemplate, setSelectedTemplate] = useState('');
  const [saveTemplateName, setSaveTemplateName] = useState('');
  const [showSaveTemplate, setShowSaveTemplate] = useState(false);

  const [showCreate, setShowCreate] = useState(false);
  const [newLogin, setNewLogin] = useState('');
  const [newPw, setNewPw] = useState('');
  const [newPwOption, setNewPwOption] = useState('random');
  const [newType, setNewType] = useState('standard');
  const [creating, setCreating] = useState(false);
  const [createdPw, setCreatedPw] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/auth');
        const data = await res.json();
        if (!data.authenticated) {
          router.replace('/login');
        }
      } catch {
        router.replace('/login');
      }
    })();
  }, [router]);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const fetchDomains = useCallback(async () => {
    if (domains.length > 0) return;
    setDomainsLoading(true);
    try {
      const res = await fetch('/api/gandi/domains');
      const data = await res.json();
      if (data.status === 'success') {
        setDomains(data.domains);
      } else {
        showToast(data.message || 'Failed to load domains', 'error');
      }
    } catch (err) {
      showToast('Failed to fetch domains: ' + err.message, 'error');
    } finally {
      setDomainsLoading(false);
    }
  }, [domains.length, showToast]);

  const fetchMailboxes = useCallback(async (domain) => {
    setMailboxesLoading(true);
    setMailboxes([]);
    try {
      const res = await fetch(`/api/gandi/mailboxes/${domain}`);
      const data = await res.json();
      if (data.status === 'success') {
        setMailboxes(data.mailboxes);
        setMailboxCount(data.totalCount);
      } else {
        showToast(data.message || 'Failed to load mailboxes', 'error');
      }
    } catch (err) {
      showToast('Failed to fetch mailboxes', 'error');
    } finally {
      setMailboxesLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (selectedDomain) {
      fetchMailboxes(selectedDomain);
      setShowCreate(false);
      setCreatedPw(null);
    }
  }, [selectedDomain, fetchMailboxes]);

  const handleDeleteMailbox = async (mailbox) => {
    if (!confirm(`Delete ${mailbox.login}@${selectedDomain}? This cannot be undone.`)) return;
    try {
      const res = await fetch(`/api/gandi/mailboxes/${selectedDomain}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mailboxId: mailbox.id }),
      });
      const data = await res.json();
      if (data.status === 'success') {
        showToast(`Deleted ${mailbox.login}@${selectedDomain}`);
        fetchMailboxes(selectedDomain);
      } else {
        showToast(data.message || 'Delete failed', 'error');
      }
    } catch {
      showToast('Delete failed', 'error');
    }
  };

  const handleCreateOne = async () => {
    if (!newLogin.trim()) {
      showToast('Enter a mailbox login', 'error');
      return;
    }
    setCreating(true);
    setCreatedPw(null);
    try {
      const pw = newPwOption === 'custom' ? newPw : '';
      const res = await fetch(`/api/gandi/mailboxes/${selectedDomain}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ login: newLogin.trim().toLowerCase(), password: pw, mailboxType: newType }),
      });
      const data = await res.json();
      if (data.status === 'success') {
        showToast(`Created ${data.email}`);
        setCreatedPw(data.password);
        setNewLogin('');
        setNewPw('');
        fetchMailboxes(selectedDomain);
      } else {
        showToast(data.message || 'Create failed', 'error');
      }
    } catch {
      showToast('Create failed', 'error');
    } finally {
      setCreating(false);
    }
  };

  const filteredDomains = domains.filter((d) =>
    d.fqdn.toLowerCase().includes(domainSearch.toLowerCase())
  );
  const checkedCount = filteredDomains.filter((d) => d._checked).length;
  const selectedDomainsList = filteredDomains.filter((d) => d._checked).map((d) => d.fqdn);
  const parsedPastedDomains = agentPastedDomains
    .split('\n')
    .map((d) => d.trim().toLowerCase().replace(/^[a-z]+:\/\//, ''))
    .filter(Boolean);
  const effectiveDomains = agentDomainMode === 'paste'
    ? [...new Set(parsedPastedDomains)]
    : selectedDomainsList;

  const saveHistory = async (progress, action, domainList, names, stopped = false) => {
    try {
      await fetch('/api/gandi/history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          domains: domainList,
          mailboxNames: names,
          summary: progress.summary || { total: progress.total, created: 0, exists: 0, errors: 0, deleted: 0, notFound: 0 },
          results: progress.log.filter((e) => e.type === 'result'),
          csv: progress.csv || '',
          stopped,
        }),
      });
      fetchHistory();
    } catch {}
  };

  const fetchHistory = useCallback(async () => {
    setHistoryLoading(true);
    try {
      const res = await fetch('/api/gandi/history?limit=15');
      const data = await res.json();
      if (data.status === 'success') {
        setAgentHistory(data.runs);
      }
    } catch {}
    setHistoryLoading(false);
  }, []);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const fetchTemplates = useCallback(async () => {
    try {
      const res = await fetch('/api/gandi/templates');
      const data = await res.json();
      if (data.status === 'success') {
        setTemplates(data.templates);
      }
    } catch {}
  }, []);

  useEffect(() => {
    fetchTemplates();
  }, [fetchTemplates]);

  const applyTemplate = (templateName) => {
    const tpl = templates.find((t) => t.name === templateName);
    if (!tpl) return;
    setSelectedTemplate(templateName);
    setAgentAction(tpl.action);
    setAgentMailboxNames(tpl.mailboxNames.join('\n'));
    setAgentPwOption(tpl.passwordOption);
    setAgentPassword(tpl.password || '');
    setAgentMailboxType(tpl.mailboxType);
    setAgentProgress(null);
  };

  const handleSaveTemplate = async () => {
    if (!saveTemplateName.trim()) {
      showToast('Enter a template name', 'error');
      return;
    }
    const names = agentMailboxNames.split('\n').map((n) => n.trim().toLowerCase()).filter(Boolean);
    if (names.length === 0) {
      showToast('Enter mailbox names first', 'error');
      return;
    }
    try {
      const res = await fetch('/api/gandi/templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: saveTemplateName.trim(),
          action: agentAction,
          mailboxNames: names,
          passwordOption: agentPwOption,
          password: agentPwOption === 'custom' ? agentPassword : '',
          mailboxType: agentMailboxType,
        }),
      });
      const data = await res.json();
      if (data.status === 'success') {
        showToast(`Template "${saveTemplateName.trim()}" saved`);
        setSaveTemplateName('');
        setShowSaveTemplate(false);
        fetchTemplates();
      } else {
        showToast(data.message || 'Save failed', 'error');
      }
    } catch {
      showToast('Save failed', 'error');
    }
  };

  const handleDeleteTemplate = async (name) => {
    if (!confirm(`Delete template "${name}"?`)) return;
    try {
      await fetch(`/api/gandi/templates?name=${encodeURIComponent(name)}`, { method: 'DELETE' });
      if (selectedTemplate === name) setSelectedTemplate('');
      fetchTemplates();
    } catch {}
  };

  const handleStop = () => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
  };

  const handleRunAgent = async () => {
    const names = agentMailboxNames
      .split('\n')
      .map((n) => n.trim().toLowerCase())
      .filter(Boolean);
    if (names.length === 0) {
      showToast('Enter at least one mailbox name', 'error');
      return;
    }
    if (effectiveDomains.length === 0) {
      showToast(agentDomainMode === 'paste' ? 'Paste at least one domain' : 'Select at least one domain', 'error');
      return;
    }
    if (agentPwOption === 'custom' && !agentPassword) {
      showToast('Enter a password', 'error');
      return;
    }

    const abortController = new AbortController();
    abortRef.current = abortController;

    setAgentRunning(true);
    setAgentProgress({ total: 0, completed: 0, log: [], summary: null, csv: null, currentDomain: null });

    try {
      const res = await fetch('/api/gandi', {
        method: agentAction === 'create' ? 'POST' : 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          domains: effectiveDomains,
          mailboxNames: names,
          mailboxCount: names.length,
          passwordOption: agentPwOption,
          password: agentPwOption === 'custom' ? agentPassword : '',
          mailboxType: agentMailboxType,
        }),
        signal: abortController.signal,
      });

      if (!res.ok && !res.headers.get('content-type')?.includes('ndjson')) {
        const data = await res.json();
        showToast(data.message || 'Operation failed', 'error');
        setAgentRunning(false);
        setAgentProgress(null);
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split('\n');
        buffer = lines.pop();

        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const msg = JSON.parse(line);

            if (msg.type === 'start') {
              setAgentProgress((prev) => ({ ...prev, total: msg.total }));
            } else if (msg.type === 'domain') {
              setAgentProgress((prev) => ({ ...prev, currentDomain: msg.domain }));
              setAgentProgress((prev) => ({
                ...prev,
                log: [...prev.log, { type: 'domain', domain: msg.domain }],
              }));
            } else if (msg.type === 'retry') {
              setAgentProgress((prev) => ({
                ...prev,
                log: [...prev.log, { type: 'retry', domain: msg.domain, login: msg.login, attempt: msg.attempt, message: msg.message }],
              }));
            } else if (msg.type === 'result') {
              setAgentProgress((prev) => {
                const entry = { type: 'result', domain: msg.domain, login: msg.login, status: msg.status };
                if (msg.message) entry.message = msg.message;
                if (msg.password) entry.password = msg.password;
                return {
                  ...prev,
                  completed: msg.completed,
                  log: [...prev.log, entry],
                };
              });
            } else if (msg.type === 'done') {
              const finalProgress = {
                total: msg.total || 0,
                completed: msg.summary.total,
                log: [],
                summary: msg.summary,
                csv: msg.csv || null,
                currentDomain: null,
              };
              setAgentProgress((prev) => ({
                ...prev,
                summary: msg.summary,
                csv: msg.csv || null,
              }));
              showToast(
                agentAction === 'create'
                  ? `Created ${msg.summary.created} mailboxes`
                  : `Deleted ${msg.summary.deleted} mailboxes`
              );
              if (selectedDomain) fetchMailboxes(selectedDomain);
              saveHistory(finalProgress, agentAction, effectiveDomains, names, false);
            }
          } catch {}
        }
      }
    } catch (err) {
      if (err.name === 'AbortError') {
        setAgentProgress((prev) => {
          saveHistory(prev, agentAction, effectiveDomains, names, true);
          return { ...prev, summary: prev.summary || { total: prev.total, created: 0, exists: 0, errors: 0, deleted: 0, notFound: 0, stopped: true } };
        });
        showToast('Stopped', 'error');
      } else {
        showToast('Request failed', 'error');
      }
    } finally {
      setAgentRunning(false);
      abortRef.current = null;
    }
  };

  const toggleDomainCheck = (fqdn) => {
    setDomains((prev) => prev.map((d) => (d.fqdn === fqdn ? { ...d, _checked: !d._checked } : d)));
  };

  const toggleAllDomains = () => {
    const allChecked = filteredDomains.every((d) => d._checked);
    setDomains((prev) =>
      prev.map((d) =>
        d.fqdn.toLowerCase().includes(domainSearch.toLowerCase()) ? { ...d, _checked: !allChecked } : d
      )
    );
  };

  const downloadCsv = () => {
    if (!agentProgress?.csv) return;
    const blob = new Blob([agentProgress.csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gandi-agent-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const pickDomain = (fqdn) => {
    setSelectedDomain(fqdn);
    setShowDomainPicker(false);
  };

  return (
    <>
      <div className="gm-topnav">
        <Link href="/agents/mailbox" className="gm-back-link">&#8592; Mailbox Agents</Link>
      </div>

      <div className="gm-tab-bar">
        <div className="gm-tab-switch">
          <button
            className={`gm-tab-pill${tab === 'agent' ? ' active' : ''}`}
            onClick={() => setTab('agent')}
          >
            <span className="gm-tab-pill-icon">&#129302;</span>
            Agent
          </button>
          <button
            className={`gm-tab-pill${tab === 'browse' ? ' active' : ''}`}
            onClick={() => setTab('browse')}
          >
            <span className="gm-tab-pill-icon">&#128269;</span>
            Browse
          </button>
          <div className="gm-tab-indicator" />
        </div>
      </div>

      <main className="gm-main">
        {tab === 'browse' && (
          <div className="gm-browse-layout">
            <div className="gm-browse-header">
              <div className="gm-browse-header-left">
                <button
                  className="gm-cta-btn"
                  onClick={() => { fetchDomains(); setShowDomainPicker(!showDomainPicker); }}
                >
                  <span className="gm-cta-icon">&#127760;</span>
                  View all domains
                  {domains.length > 0 && <span className="gm-cta-badge">{domains.length}</span>}
                </button>
                {selectedDomain && (
                  <div className="gm-active-domain">
                    <span className="gm-active-dot" />
                    <code className="gm-active-fqdn">{selectedDomain}</code>
                    <button className="gm-active-clear" onClick={() => setSelectedDomain(null)}>&#10005;</button>
                  </div>
                )}
              </div>
              {selectedDomain && (
                <button
                  className="gm-cta-btn gm-cta-btn-outline"
                  onClick={() => { setShowCreate(!showCreate); setCreatedPw(null); }}
                >
                  {showCreate ? 'Cancel' : '+ New Mailbox'}
                </button>
              )}
            </div>

            {showDomainPicker && (
              <div className="gm-picker">
                <div className="gm-picker-head">
                  <div className="gm-search-wrap">
                    <span className="gm-search-icon">&#128269;</span>
                    <input
                      type="text"
                      className="gm-search"
                      placeholder="Search domains..."
                      value={domainSearch}
                      onChange={(e) => setDomainSearch(e.target.value)}
                      autoFocus
                    />
                  </div>
                  <button className="gm-picker-close" onClick={() => setShowDomainPicker(false)}>&#10005;</button>
                </div>
                <div className="gm-picker-body">
                  {domainsLoading ? (
                    <div className="gm-picker-empty"><div className="spinner" /></div>
                  ) : filteredDomains.length === 0 ? (
                    <div className="gm-picker-empty">{domainSearch ? 'No matches' : 'No domains found'}</div>
                  ) : (
                    filteredDomains.map((d) => (
                      <div
                        key={d.fqdn}
                        className={`gm-picker-row${selectedDomain === d.fqdn ? ' selected' : ''}`}
                        onClick={() => pickDomain(d.fqdn)}
                      >
                        <span className="gm-pick-fqdn">{d.fqdn}</span>
                        {d.status === 'active' && <span className="gm-pick-dot" />}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {selectedDomain ? (
              <div className="gm-mailbox-area">
                {showCreate && (
                  <div className="gm-create-card">
                    <div className="gm-create-title">Create Mailbox</div>
                    <div className="gm-create-row">
                      <input type="text" className="form-input" placeholder="Login (e.g. info)" value={newLogin} onChange={(e) => setNewLogin(e.target.value)} />
                      <select className="form-select" value={newType} onChange={(e) => setNewType(e.target.value)}>
                        <option value="standard">Standard</option>
                        <option value="standard_2023">Standard 2023</option>
                        <option value="premium">Premium</option>
                      </select>
                    </div>
                    <div className="gm-create-pw">
                      <label className="gm-radio-label"><input type="radio" name="singlePw" checked={newPwOption === 'random'} onChange={() => setNewPwOption('random')} /> Random</label>
                      <label className="gm-radio-label"><input type="radio" name="singlePw" checked={newPwOption === 'custom'} onChange={() => setNewPwOption('custom')} /> Custom:</label>
                      {newPwOption === 'custom' && <input type="text" className="form-input gm-pw-field" placeholder="Password" value={newPw} onChange={(e) => setNewPw(e.target.value)} />}
                    </div>
                    <button className="gm-cta-btn gm-cta-btn-sm" onClick={handleCreateOne} disabled={creating || !newLogin.trim()}>
                      {creating ? <><span className="spinner" /> Creating...</> : 'Create'}
                    </button>
                    {createdPw && <div className="gm-created-pw">Password: <code>{createdPw}</code></div>}
                  </div>
                )}

                <div className="gm-mailbox-count-row">
                  <span className="gm-mailbox-count">{mailboxesLoading ? '...' : `${mailboxCount} mailbox${mailboxCount !== 1 ? 'es' : ''}`}</span>
                </div>

                {mailboxesLoading ? (
                  <div className="gm-list-empty"><div className="spinner" /></div>
                ) : mailboxes.length === 0 ? (
                  <div className="gm-list-empty">
                    <div className="gm-list-empty-icon">&#128237;</div>
                    <h3>No mailboxes yet</h3>
                    <p>Create one with the + New Mailbox button</p>
                  </div>
                ) : (
                  <div className="gm-mailbox-grid">
                    {mailboxes.map((mb) => (
                      <div key={mb.id} className="gm-mb-card">
                        <div className="gm-mb-avatar">{mb.login.charAt(0).toUpperCase()}</div>
                        <div className="gm-mb-info">
                          <span className="gm-mb-email">{mb.login}@{selectedDomain}</span>
                          <div className="gm-mb-tags">
                            <span className="gm-mb-type-tag">{mb.mailbox_type}</span>
                            {mb.aliases && mb.aliases.length > 0 && (
                              <span className="gm-mb-alias-tag">{mb.aliases.length} alias{mb.aliases.length !== 1 ? 'es' : ''}</span>
                            )}
                          </div>
                        </div>
                        <button className="gm-mb-del" onClick={() => handleDeleteMailbox(mb)} title="Delete mailbox">
                          <span className="gm-mb-del-icon">&#128465;</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="gm-empty-state">
                <div className="gm-empty-state-ring">&#128231;</div>
                <h2>Select a domain</h2>
                <p>Click &ldquo;View all domains&rdquo; to browse and pick a domain</p>
              </div>
            )}
          </div>
        )}

        {tab === 'agent' && (
          <div className="gm-agent-layout">
            <div className="gm-agent-header">
              <div className="gm-agent-header-icon">&#129302;</div>
              <div>
                <h2>Mailbox Agent</h2>
                <p>Bulk create or delete mailboxes across domains</p>
              </div>
            </div>

            <div className="gm-agent-card">
              <div className="gm-agent-section">
                <div className="gm-section-label">Template</div>
                <div className="gm-template-row">
                  <select
                    className="form-select gm-template-select"
                    value={selectedTemplate}
                    onChange={(e) => {
                      if (e.target.value) {
                        applyTemplate(e.target.value);
                      } else {
                        setSelectedTemplate('');
                      }
                    }}
                  >
                    <option value="">Manual</option>
                    {templates.map((t) => (
                      <option key={t.name} value={t.name}>{t.name}</option>
                    ))}
                  </select>
                  <button
                    className="gm-cta-btn gm-cta-btn-outline gm-cta-btn-sm"
                    onClick={() => setShowSaveTemplate(!showSaveTemplate)}
                  >
                    Save as template
                  </button>
                </div>
                {showSaveTemplate && (
                  <div className="gm-save-template">
                    <input
                      type="text"
                      className="form-input gm-template-name-input"
                      placeholder="Template name"
                      value={saveTemplateName}
                      onChange={(e) => setSaveTemplateName(e.target.value)}
                    />
                    <button className="gm-cta-btn gm-cta-btn-sm" onClick={handleSaveTemplate}>
                      Save
                    </button>
                  </div>
                )}
                {templates.length > 0 && (
                  <div className="gm-template-chips">
                    {templates.map((t) => (
                      <span key={t.name} className={`gm-template-chip${selectedTemplate === t.name ? ' active' : ''}`}>
                        <button className="gm-chip-apply" onClick={() => applyTemplate(t.name)}>
                          {t.name}
                          <span className="gm-chip-count">{t.mailboxNames.length}</span>
                        </button>
                        <button className="gm-chip-del" onClick={() => handleDeleteTemplate(t.name)} title="Delete template">&#10005;</button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="gm-agent-section">
                <div className="gm-section-label">Action</div>
                <div className="gm-action-toggle">
                  <button className={`gm-action-opt${agentAction === 'create' ? ' active' : ''}`} onClick={() => { setAgentAction('create'); setAgentProgress(null); }}>
                    <span className="gm-action-opt-icon">&#10024;</span> Create
                  </button>
                  <button className={`gm-action-opt gm-action-opt-danger${agentAction === 'delete' ? ' active' : ''}`} onClick={() => { setAgentAction('delete'); setAgentProgress(null); }}>
                    <span className="gm-action-opt-icon">&#128465;</span> Delete
                  </button>
                </div>
              </div>

              <div className="gm-agent-section">
                <div className="gm-section-label">Target Domains</div>
                <div className="gm-domain-source-row">
                  <button
                    className={`gm-source-btn${agentDomainMode === 'select' ? ' active' : ''}`}
                    onClick={() => setAgentDomainMode('select')}
                  >
                    &#9745; Select
                  </button>
                  <button
                    className={`gm-source-btn${agentDomainMode === 'paste' ? ' active' : ''}`}
                    onClick={() => setAgentDomainMode('paste')}
                  >
                    &#128203; Paste
                  </button>
                </div>
                {agentDomainMode === 'select' ? (
                  <div className="gm-domain-status">
                    <button
                      className="gm-cta-btn gm-cta-btn-outline gm-cta-btn-sm"
                      onClick={() => { fetchDomains(); setShowDomainPicker(!showDomainPicker); }}
                    >
                      &#127760; {showDomainPicker ? 'Hide' : 'Show'} domains
                    </button>
                    {selectedDomainsList.length > 0 && (
                      <span className="gm-domain-count-badge">{selectedDomainsList.length} selected</span>
                    )}
                  </div>
                ) : (
                  <div className="gm-paste-area">
                    <textarea
                      className="gm-agent-textarea"
                      placeholder={`gozengrow.online\ngozengrow.xyz\ngozen-content.tech`}
                      value={agentPastedDomains}
                      onChange={(e) => setAgentPastedDomains(e.target.value)}
                      rows={4}
                    />
                    {parsedPastedDomains.length > 0 && (
                      <span className="gm-parsed-badge">{parsedPastedDomains.length} parsed</span>
                    )}
                  </div>
                )}
              </div>

              {showDomainPicker && tab === 'agent' && (
                <div className="gm-picker">
                  <div className="gm-picker-head">
                    <div className="gm-search-wrap">
                      <span className="gm-search-icon">&#128269;</span>
                      <input
                        type="text"
                        className="gm-search"
                        placeholder="Search domains..."
                        value={domainSearch}
                        onChange={(e) => setDomainSearch(e.target.value)}
                        autoFocus
                      />
                    </div>
                    <label className="gm-check-all">
                      <input
                        type="checkbox"
                        checked={checkedCount === filteredDomains.length && filteredDomains.length > 0}
                        onChange={toggleAllDomains}
                      />
                      <span className="gm-check-all-label">All{checkedCount > 0 ? ` (${checkedCount})` : ''}</span>
                    </label>
                    <button className="gm-picker-close" onClick={() => setShowDomainPicker(false)}>&#10005;</button>
                  </div>
                  <div className="gm-picker-body">
                    {domainsLoading ? (
                      <div className="gm-picker-empty"><div className="spinner" /></div>
                    ) : filteredDomains.length === 0 ? (
                      <div className="gm-picker-empty">{domainSearch ? 'No matches' : 'No domains found'}</div>
                    ) : (
                      filteredDomains.map((d) => (
                        <div
                          key={d.fqdn}
                          className={`gm-picker-row${d._checked ? ' checked' : ''}`}
                          onClick={() => toggleDomainCheck(d.fqdn)}
                        >
                          <input type="checkbox" checked={!!d._checked} className="gm-pick-check" readOnly />
                          <span className="gm-pick-fqdn">{d.fqdn}</span>
                          {d.status === 'active' && <span className="gm-pick-dot" />}
                          {d._checked && <span className="gm-pick-tag">selected</span>}
                        </div>
                      ))
                    )}
                  </div>
                  {checkedCount > 0 && (
                    <div className="gm-picker-foot">
                      <button className="gm-cta-btn gm-cta-btn-sm" onClick={() => setShowDomainPicker(false)}>
                        Done &mdash; {checkedCount} selected
                      </button>
                    </div>
                  )}
                </div>
              )}

              <div className="gm-agent-section">
                <div className="gm-section-label">Mailbox Names</div>
                <p className="gm-agent-hint">One login per line</p>
                <textarea className="gm-agent-textarea" placeholder={`ambi\ninfo`} value={agentMailboxNames} onChange={(e) => setAgentMailboxNames(e.target.value)} rows={3} />
              </div>

              {agentAction === 'create' && (
                <>
                  <div className="gm-agent-section">
                    <div className="gm-section-label">Mailbox Type</div>
                    <select className="form-select gm-agent-select" value={agentMailboxType} onChange={(e) => setAgentMailboxType(e.target.value)}>
                      <option value="standard">Standard</option>
                      <option value="standard_2023">Standard 2023</option>
                      <option value="premium">Premium</option>
                    </select>
                  </div>
                  <div className="gm-agent-section">
                    <div className="gm-section-label">Password</div>
                    <div className="gm-pw-row">
                      <label className="gm-radio-label"><input type="radio" name="agentPw" checked={agentPwOption === 'random'} onChange={() => setAgentPwOption('random')} /> Random (CSV download)</label>
                      <label className="gm-radio-label"><input type="radio" name="agentPw" checked={agentPwOption === 'custom'} onChange={() => setAgentPwOption('custom')} /> Same for all</label>
                      {agentPwOption === 'custom' && <input type="text" className="form-input gm-pw-field" placeholder="Password" value={agentPassword} onChange={(e) => setAgentPassword(e.target.value)} />}
                    </div>
                  </div>
                </>
              )}

              <div className="gm-run-row">
                <button className="gm-run-btn" onClick={handleRunAgent} disabled={agentRunning || effectiveDomains.length === 0}>
                  {agentRunning
                    ? <><span className="spinner" /> Running...</>
                    : `${agentAction === 'create' ? 'Create' : 'Delete'} across ${effectiveDomains.length} domain${effectiveDomains.length !== 1 ? 's' : ''}`}
                </button>
                {agentRunning && (
                  <button className="gm-stop-btn" onClick={handleStop}>
                    &#9632; Stop
                  </button>
                )}
              </div>
            </div>

            {agentProgress && (
              <div className="gm-progress-card">
                <div className="gm-progress-header">
                  <div className="gm-progress-info">
                    <span className="gm-progress-label">
                      {agentProgress.summary ? 'Done' : agentProgress.currentDomain ? `Processing ${agentProgress.currentDomain}` : 'Starting...'}
                    </span>
                    <span className="gm-progress-count">{agentProgress.completed}/{agentProgress.total}</span>
                  </div>
                  {agentProgress.summary && agentProgress.csv && (
                    <button className="gm-csv-btn" onClick={downloadCsv}>&#11015; CSV</button>
                  )}
                </div>

                <div className="gm-progress-bar-track">
                  <div
                    className="gm-progress-bar-fill"
                    style={{ width: agentProgress.total > 0 ? `${(agentProgress.completed / agentProgress.total) * 100}%` : '0%' }}
                  />
                </div>

                {agentProgress.summary && (
                  <div className="gm-result-stats">
                    {agentAction === 'create' ? (
                      <>
                        <span className="gm-stat gm-stat-ok">{agentProgress.summary.created} created</span>
                        <span className="gm-stat gm-stat-info">{agentProgress.summary.exists} existed</span>
                        <span className="gm-stat gm-stat-err">{agentProgress.summary.errors} errors</span>
                      </>
                    ) : (
                      <>
                        <span className="gm-stat gm-stat-ok">{agentProgress.summary.deleted} deleted</span>
                        <span className="gm-stat gm-stat-info">{agentProgress.summary.notFound} not found</span>
                        <span className="gm-stat gm-stat-err">{agentProgress.summary.errors} errors</span>
                      </>
                    )}
                  </div>
                )}

                <div className="gm-live-log" ref={(el) => { if (el) el.scrollTop = el.scrollHeight; }}>
                  {agentProgress.log.map((entry, i) => {
                    if (entry.type === 'domain') {
                      return (
                        <div key={i} className="gm-log-domain">
                          <span className="gm-log-domain-icon">&#127760;</span>
                          <span className="gm-log-domain-name">{entry.domain}</span>
                        </div>
                      );
                    }
                    if (entry.type === 'retry') {
                      return (
                        <div key={i} className="gm-log-row gm-log-retry">
                          <span className="gm-log-email">{entry.login}@{entry.domain}</span>
                          <span className="gm-log-status">Retry #{entry.attempt}</span>
                        </div>
                      );
                    }
                    return (
                      <div key={i} className={`gm-log-row gm-log-${entry.status}`}>
                        <span className="gm-log-email">{entry.login}@{entry.domain}</span>
                        <span className={`gm-log-status gm-ls-${entry.status}`}>
                          {STATUS_LABEL[entry.status] || entry.status}
                        </span>
                      </div>
                    );
                  })}
                  {agentRunning && (
                    <div className="gm-log-row gm-log-pulse">
                      <span className="gm-log-email gm-log-waiting">Waiting for next...</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {agentHistory.length > 0 && (
              <div className="gm-history-section">
                <div className="gm-history-head">
                  <h3>History</h3>
                  <button className="gm-history-clear" onClick={async () => {
                    if (!confirm('Clear all history?')) return;
                    await fetch('/api/gandi/history', { method: 'DELETE' });
                    fetchHistory();
                  }}>Clear all</button>
                </div>
                <div className="gm-history-list">
                  {agentHistory.map((run) => {
                    const date = new Date(run.createdAt);
                    const timeStr = date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) + ' ' + date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
                    const isCreate = run.action === 'create';
                    const resultCount = isCreate ? run.summary.created : run.summary.deleted;
                    const resultLabel = isCreate ? 'created' : 'deleted';
                    return (
                      <div key={run._id} className="gm-history-item">
                        <div className="gm-hi-left">
                          <div className={`gm-hi-icon ${isCreate ? 'gm-hi-create' : 'gm-hi-delete'}`}>
                            {isCreate ? '✨' : '🗑'}
                          </div>
                          <div className="gm-hi-info">
                            <div className="gm-hi-title">
                              {resultCount} {resultLabel}
                              {run.stopped && <span className="gm-hi-stopped">Stopped</span>}
                            </div>
                            <div className="gm-hi-meta">
                              {run.domains.length} domain{run.domains.length !== 1 ? 's' : ''} &middot; {run.mailboxNames.length} name{run.mailboxNames.length !== 1 ? 's' : ''}
                            </div>
                          </div>
                        </div>
                        <div className="gm-hi-right">
                          <div className="gm-hi-time">{timeStr}</div>
                          {(run.summary.errors > 0 || run.summary.exists > 0 || run.summary.notFound > 0) && (
                            <div className="gm-hi-stats">
                              {isCreate && run.summary.exists > 0 && <span className="gm-hi-stat-info">{run.summary.exists} existed</span>}
                              {!isCreate && run.summary.notFound > 0 && <span className="gm-hi-stat-info">{run.summary.notFound} not found</span>}
                              {run.summary.errors > 0 && <span className="gm-hi-stat-err">{run.summary.errors} errors</span>}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {toast && (
        <div className={`toast ${toast.type}`}>
          <span>{toast.type === 'success' ? '✓' : '✕'}</span>
          {toast.message}
        </div>
      )}
    </>
  );
}
