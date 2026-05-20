'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';

export default function PromptStudio() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [prompts, setPrompts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [toast, setToast] = useState(null);

  // Sidebar
  const [sideSearch, setSideSearch] = useState('');
  const [filterCat, setFilterCat] = useState('');

  // Editor state
  const [editContent, setEditContent] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  // Create modal
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [creating, setCreating] = useState(false);

  // Endpoint copy
  const [copiedEndpoint, setCopiedEndpoint] = useState(false);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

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
    })();
  }, [router]);

  const fetchPrompts = useCallback(async () => {
    try {
      const res = await fetch('/api/prompts');
      const data = await res.json();
      if (data.status === 'success') {
        setPrompts(data.prompts || []);
      }
    } catch {
      showToast('Failed to load prompts', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchPrompts();
  }, [fetchPrompts]);

  const selectPrompt = (p) => {
    if (dirty && !confirm('You have unsaved changes. Discard?')) return;
    setSelected(p);
    setEditContent(p.content);
    setEditDesc(p.description || '');
    setEditCategory(p.category || '');
    setDirty(false);
  };

  const handleSave = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      const res = await fetch('/api/prompts', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: selected.id,
          content: editContent,
          description: editDesc,
          category: editCategory,
        }),
      });
      const data = await res.json();
      if (data.status === 'success') {
        showToast('Prompt saved');
        setSelected(data.prompt);
        setDirty(false);
        fetchPrompts();
      } else {
        showToast(data.message || 'Failed to save', 'error');
      }
    } catch {
      showToast('Error saving prompt', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleCreate = async () => {
    if (!newName.trim() || !newContent.trim()) {
      showToast('Name and content are required', 'error');
      return;
    }
    setCreating(true);
    try {
      const res = await fetch('/api/prompts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newName,
          content: newContent,
          description: newDesc,
          category: newCategory,
        }),
      });
      const data = await res.json();
      if (data.status === 'success') {
        showToast(`Prompt "${data.prompt.name}" created`);
        setShowCreate(false);
        setNewName('');
        setNewContent('');
        setNewDesc('');
        setNewCategory('');
        fetchPrompts();
        setSelected(data.prompt);
        setEditContent(data.prompt.content);
        setEditDesc(data.prompt.description || '');
        setEditCategory(data.prompt.category || '');
        setDirty(false);
      } else {
        showToast(data.message || 'Failed to create', 'error');
      }
    } catch {
      showToast('Error creating prompt', 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async () => {
    if (!selected) return;
    if (!confirm(`Delete prompt "${selected.name}"? This cannot be undone.`)) return;
    try {
      const res = await fetch(`/api/prompts?id=${selected.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.status === 'success') {
        showToast('Prompt deleted');
        setSelected(null);
        setDirty(false);
        fetchPrompts();
      } else {
        showToast(data.message || 'Failed to delete', 'error');
      }
    } catch {
      showToast('Error deleting prompt', 'error');
    }
  };

  const copyEndpoint = () => {
    if (!selected) return;
    const base = typeof window !== 'undefined' ? window.location.origin : '';
    navigator.clipboard.writeText(`${base}/api/prompts/${selected.name}`).then(() => {
      setCopiedEndpoint(true);
      showToast('API endpoint copied!');
      setTimeout(() => setCopiedEndpoint(false), 2000);
    });
  };

  const categories = [...new Set(prompts.map((p) => p.category).filter(Boolean))];

  const filtered = prompts.filter((p) => {
    const matchSearch =
      p.name.toLowerCase().includes(sideSearch.toLowerCase()) ||
      (p.description && p.description.toLowerCase().includes(sideSearch.toLowerCase()));
    const matchCat = !filterCat || p.category === filterCat;
    return matchSearch && matchCat;
  });

  const handleLogout = async () => {
    await fetch('/api/auth', { method: 'DELETE' });
    window.location.href = '/login';
  };

  return (
    <div className="ps-wrapper">
      {/* Nav */}
      <nav className="top-nav">
        <div className="nav-brand">
          <a href="/" className="nav-back" title="Back to Hub">←</a>
          <img className="nav-logo" src="/gozen-logo.png" alt="Gozen" />
          <div>
            <div className="nav-title">Prompt Studio</div>
            <div className="nav-subtitle">Manage & Serve Prompts</div>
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

      <div className="ps-layout">
        {/* Sidebar */}
        <aside className="ps-sidebar">
          <div className="ps-sidebar-top">
            <button className="btn btn-primary ps-new-btn" onClick={() => setShowCreate(true)}>
              <span>＋</span> New Prompt
            </button>
            <div className="ps-search-wrap">
              <span className="search-icon">🔍</span>
              <input
                type="text"
                className="ps-search"
                placeholder="Search prompts..."
                value={sideSearch}
                onChange={(e) => setSideSearch(e.target.value)}
              />
            </div>
            {categories.length > 0 && (
              <select
                className="ps-cat-filter"
                value={filterCat}
                onChange={(e) => setFilterCat(e.target.value)}
              >
                <option value="">All Categories</option>
                {categories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            )}
          </div>

          <div className="ps-prompt-list">
            {loading ? (
              <div className="ps-list-empty">
                <div className="spinner" style={{ margin: '0 auto' }} />
              </div>
            ) : filtered.length === 0 ? (
              <div className="ps-list-empty">
                <span className="ps-list-empty-icon">⚡</span>
                <span>{sideSearch ? 'No matches' : 'No prompts yet'}</span>
              </div>
            ) : (
              filtered.map((p) => (
                <div
                  key={p.id}
                  className={`ps-prompt-item${selected?.id === p.id ? ' active' : ''}`}
                  onClick={() => selectPrompt(p)}
                >
                  <div className="ps-item-top">
                    <span className="ps-item-name">{p.name}</span>
                    <span className="ps-item-ver">v{p.version || 1}</span>
                  </div>
                  {p.description && (
                    <span className="ps-item-desc">{p.description}</span>
                  )}
                  <div className="ps-item-meta">
                    {p.category && <span className="ps-item-cat">{p.category}</span>}
                    <span className="ps-item-time">
                      {new Date(p.updatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </aside>

        {/* Main Editor */}
        <main className="ps-main">
          {!selected ? (
            <div className="ps-empty">
              <div className="ps-empty-icon">⚡</div>
              <h2>Select a prompt to edit</h2>
              <p>Or create a new one to get started</p>
              <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
                <span>＋</span> New Prompt
              </button>
            </div>
          ) : (
            <>
              <div className="ps-editor-header">
                <div className="ps-editor-title-row">
                  <h2 className="ps-editor-name">{selected.name}</h2>
                  <span className="ps-editor-ver">v{selected.version || 1}</span>
                  {dirty && <span className="ps-unsaved-dot" title="Unsaved changes" />}
                </div>
                <div className="ps-editor-actions">
                  <button
                    className={`btn btn-ghost btn-sm${copiedEndpoint ? ' ps-copied' : ''}`}
                    onClick={copyEndpoint}
                    title="Copy API endpoint"
                  >
                    {copiedEndpoint ? '✅ Copied' : '🔗 Copy API'}
                  </button>
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={handleSave}
                    disabled={saving || !dirty}
                  >
                    {saving ? <><span className="spinner" /> Saving...</> : '💾 Save'}
                  </button>
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={handleDelete}
                  >
                    🗑
                  </button>
                </div>
              </div>

              <div className="ps-editor-api">
                <span className="ps-api-method">GET</span>
                <code className="ps-api-url">
                  {typeof window !== 'undefined' ? window.location.origin : ''}/api/prompts/{selected.name}
                </code>
              </div>

              <div className="ps-meta-row">
                <div className="ps-meta-field">
                  <label>Description</label>
                  <input
                    type="text"
                    className="ps-meta-input"
                    placeholder="What is this prompt for?"
                    value={editDesc}
                    onChange={(e) => { setEditDesc(e.target.value); setDirty(true); }}
                  />
                </div>
                <div className="ps-meta-field ps-meta-short">
                  <label>Category</label>
                  <input
                    type="text"
                    className="ps-meta-input"
                    placeholder="e.g. sales, onboarding"
                    value={editCategory}
                    onChange={(e) => { setEditCategory(e.target.value); setDirty(true); }}
                  />
                </div>
              </div>

              <div className="ps-editor-wrap">
                <div className="ps-editor-label">
                  <span>Prompt Content</span>
                  <span className="ps-char-count">{editContent.length} chars</span>
                </div>
                <textarea
                  className="ps-editor-textarea"
                  value={editContent}
                  onChange={(e) => { setEditContent(e.target.value); setDirty(true); }}
                  placeholder="Write your prompt here..."
                  spellCheck={false}
                />
              </div>
            </>
          )}
        </main>
      </div>

      {/* Create Modal */}
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal ps-create-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>⚡ New Prompt</h2>
              <button className="modal-close" onClick={() => setShowCreate(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name (becomes the API slug)</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. welcome-email, sales-pitch"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  autoFocus
                />
                {newName.trim() && (
                  <p className="form-hint">
                    Endpoint: <code>/api/prompts/{newName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}</code>
                  </p>
                )}
              </div>
              <div className="form-group">
                <label className="form-label">Description <span style={{ color: 'var(--text-muted)' }}>(optional)</span></label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="What is this prompt for?"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Category <span style={{ color: 'var(--text-muted)' }}>(optional)</span></label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. sales, onboarding, support"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Prompt Content</label>
                <textarea
                  className="form-textarea"
                  placeholder="Write your prompt here..."
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  style={{ minHeight: '180px' }}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setShowCreate(false)}>Cancel</button>
              <button
                className="btn btn-primary"
                onClick={handleCreate}
                disabled={creating || !newName.trim() || !newContent.trim()}
              >
                {creating ? <><span className="spinner" /> Creating...</> : '⚡ Create Prompt'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className={`toast ${toast.type}`}>
          <span>{toast.type === 'success' ? '✅' : '❌'}</span>
          {toast.message}
        </div>
      )}
    </div>
  );
}
