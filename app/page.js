'use client';

import { useState, useEffect, useCallback } from 'react';

export default function Dashboard() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showPreview, setShowPreview] = useState(null);
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Form state
  const [formName, setFormName] = useState('');
  const [formHostpath, setFormHostpath] = useState('');
  const [formHtml, setFormHtml] = useState('');

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const fetchDocuments = useCallback(async () => {
    try {
      const res = await fetch('/api/documents');
      const data = await res.json();
      setDocuments(data.documents || []);
    } catch {
      showToast('Failed to fetch documents', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!formName || !formHostpath || !formHtml) {
      showToast('Please fill in all fields', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formName,
          documentHtml: formHtml,
          hostpath: formHostpath,
        }),
      });
      const data = await res.json();
      if (data.status === 'success') {
        showToast(`Document hosted at /${data.document.slug}`);
        setShowModal(false);
        setFormName('');
        setFormHostpath('');
        setFormHtml('');
        fetchDocuments();
      } else {
        showToast(data.message || 'Failed to create', 'error');
      }
    } catch {
      showToast('Error creating document', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (!confirm(`Delete document "${name}"? This cannot be undone.`)) return;
    try {
      const res = await fetch(`/api/documents/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.status === 'success') {
        showToast('Document deleted');
        fetchDocuments();
      } else {
        showToast('Failed to delete', 'error');
      }
    } catch {
      showToast('Error deleting document', 'error');
    }
  };

  const copyLink = (slug) => {
    const url = `${window.location.origin}/${slug}`;
    navigator.clipboard.writeText(url).then(() => {
      showToast('Link copied to clipboard!');
    });
  };

  const handleLogout = async () => {
    await fetch('/api/auth', { method: 'DELETE' });
    window.location.href = '/login';
  };

  const filtered = documents.filter(
    (d) =>
      d.name.toLowerCase().includes(search.toLowerCase()) ||
      d.slug.toLowerCase().includes(search.toLowerCase())
  );

  const recentCount = documents.filter((d) => {
    const created = new Date(d.createdAt);
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    return created > weekAgo;
  }).length;

  const todayCount = documents.filter((d) => {
    const created = new Date(d.createdAt);
    const today = new Date();
    return created.toDateString() === today.toDateString();
  }).length;

  return (
    <div className="app-wrapper">
      {/* Top Nav */}
      <nav className="top-nav">
        <div className="nav-brand">
          <img className="nav-logo" src="/gozen-logo.png" alt="Gozen" />
          <div>
            <div className="nav-title">Document Hub</div>
            <div className="nav-subtitle">Growth Plan Manager</div>
          </div>
        </div>
        <div className="nav-actions">
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            <span>＋</span> New Document
          </button>
          <button className="btn btn-ghost" onClick={handleLogout} title="Logout">
            🚪 Logout
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main className="main-content">
        {/* Stats */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon purple">📄</div>
            <div className="stat-value">{documents.length}</div>
            <div className="stat-label">Total Documents</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon green">✨</div>
            <div className="stat-value">{todayCount}</div>
            <div className="stat-label">Created Today</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon blue">📅</div>
            <div className="stat-value">{recentCount}</div>
            <div className="stat-label">Last 7 Days</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon orange">🔗</div>
            <div className="stat-value">{documents.length}</div>
            <div className="stat-label">Active Links</div>
          </div>
        </div>

        {/* Section Header */}
        <div className="section-header">
          <h2 className="section-title">All Documents</h2>
        </div>

        {/* Toolbar */}
        <div className="toolbar">
          <div className="search-wrapper">
            <span className="search-icon">🔍</span>
            <input
              type="text"
              className="search-input"
              placeholder="Search by name or path..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button className="btn btn-ghost" onClick={fetchDocuments}>
            ↻ Refresh
          </button>
        </div>

        {/* Table */}
        {loading ? (
          <div className="empty-state">
            <div className="spinner" style={{ margin: '0 auto' }}></div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="doc-table-wrapper">
            <div className="empty-state">
              <div className="empty-icon">📋</div>
              <div className="empty-title">
                {search ? 'No matching documents' : 'No documents yet'}
              </div>
              <div className="empty-desc">
                {search
                  ? 'Try a different search term'
                  : 'Create your first document to get started'}
              </div>
              {!search && (
                <button
                  className="btn btn-primary"
                  onClick={() => setShowModal(true)}
                >
                  <span>＋</span> Create Document
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="doc-table-wrapper">
            <table className="doc-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Path</th>
                  <th>Created</th>
                  <th>Updated</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((doc) => (
                  <tr key={doc.id}>
                    <td>
                      <span className="doc-name">{doc.name}</span>
                    </td>
                    <td>
                      <span className="doc-slug">/{doc.slug}</span>
                    </td>
                    <td>
                      <span className="doc-date">
                        {new Date(doc.createdAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </span>
                    </td>
                    <td>
                      <span className="doc-date">
                        {new Date(doc.updatedAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </span>
                    </td>
                    <td>
                      <div className="doc-actions">
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() =>
                            window.open(`/${doc.slug}`, '_blank')
                          }
                          title="Open document"
                        >
                          🔗 Open
                        </button>
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => copyLink(doc.slug)}
                          title="Copy link"
                        >
                          📋 Copy
                        </button>
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => setShowPreview(doc)}
                          title="Preview"
                        >
                          👁 Preview
                        </button>
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(doc.id, doc.name)}
                          title="Delete"
                        >
                          🗑
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>

      {/* Create Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Create New Document</h2>
              <button
                className="modal-close"
                onClick={() => setShowModal(false)}
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. Hasan Legal"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    required
                  />
                  <p className="form-hint">
                    The name of the person/company this document is for
                  </p>
                </div>
                <div className="form-group">
                  <label className="form-label">Host Path</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. hasan-legal"
                    value={formHostpath}
                    onChange={(e) => setFormHostpath(e.target.value)}
                    required
                  />
                  <p className="form-hint">
                    The URL path where this document will be accessible (e.g.
                    domain/{formHostpath || 'your-path'})
                  </p>
                </div>
                <div className="form-group">
                  <label className="form-label">Document HTML</label>
                  <textarea
                    className="form-textarea"
                    placeholder="Paste your HTML document content here..."
                    value={formHtml}
                    onChange={(e) => setFormHtml(e.target.value)}
                    required
                  />
                  <p className="form-hint">
                    The raw HTML content of the document
                  </p>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? (
                    <>
                      <span className="spinner"></span> Creating...
                    </>
                  ) : (
                    <>🚀 Create & Host</>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {showPreview && (
        <div
          className="modal-overlay"
          onClick={() => setShowPreview(null)}
        >
          <div
            className="modal"
            style={{ maxWidth: '900px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h2>Preview: {showPreview.name}</h2>
              <button
                className="modal-close"
                onClick={() => setShowPreview(null)}
              >
                ✕
              </button>
            </div>
            <div className="modal-body">
              <div
                className="preview-frame"
                dangerouslySetInnerHTML={{ __html: showPreview.html }}
              />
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
