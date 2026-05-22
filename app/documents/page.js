'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

function formatDuration(seconds) {
  if (!seconds || seconds === 0) return '0s';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  if (m === 0) return `${s}s`;
  return `${m}m ${s}s`;
}

function timeAgo(dateStr) {
  if (!dateStr) return '—';
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return `${Math.floor(days / 7)}w ago`;
}

export default function Dashboard() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showPreview, setShowPreview] = useState(null);
  const [previewHtml, setPreviewHtml] = useState('');
  const [previewLoading, setPreviewLoading] = useState(false);
  const [showAnalytics, setShowAnalytics] = useState(null);
  const [analyticsData, setAnalyticsData] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [analyticsMap, setAnalyticsMap] = useState({});
  const [teamMembers, setTeamMembers] = useState([]);
  const [showTeamModal, setShowTeamModal] = useState(false);
  const [showApiDocs, setShowApiDocs] = useState(false);
  const [newMemberName, setNewMemberName] = useState('');
  const [showNotes, setShowNotes] = useState(null);
  const [notes, setNotes] = useState([]);
  const [notesLoading, setNotesLoading] = useState(false);
  const [newNote, setNewNote] = useState('');
  const [notesMap, setNotesMap] = useState({});
  const [openMenuId, setOpenMenuId] = useState(null);
  const [search, setSearch] = useState('');
  const [filterAssignee, setFilterAssignee] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [filterIndustry, setFilterIndustry] = useState('');
  const [toast, setToast] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [displayLimit, setDisplayLimit] = useState(200);

  // Auth / role state
  const [currentUser, setCurrentUser] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const [showUsersModal, setShowUsersModal] = useState(false);
  const [allUsers, setAllUsers] = useState([]);
  const [newUserForm, setNewUserForm] = useState({ username: '', password: '', role: 'user', teamMemberName: '' });

  // Assign Leads state
  const [showAssignLeads, setShowAssignLeads] = useState(false);
  const [alTab, setAlTab] = useState('assign');
  const [alUrls, setAlUrls] = useState('');
  const [alTeam, setAlTeam] = useState('');
  const [alSubmitting, setAlSubmitting] = useState(false);
  const [alResult, setAlResult] = useState(null);
  const [alHistory, setAlHistory] = useState([]);
  const [alHistoryLoading, setAlHistoryLoading] = useState(false);
  const [alExpandedId, setAlExpandedId] = useState(null);
  const [alCopied, setAlCopied] = useState(false);

  const isAdmin = currentUser?.role === 'admin';
  const isTeam = currentUser?.role === 'team';
  const isViewOnly = currentUser?.role === 'user' || currentUser?.role === 'team';

  // Form state
  const [formName, setFormName] = useState('');
  const [formHostpath, setFormHostpath] = useState('');
  const [formHtml, setFormHtml] = useState('');

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const fetchCurrentUser = useCallback(async () => {
    try {
      const res = await fetch('/api/auth');
      const data = await res.json();
      if (data.authenticated && data.user) {
        setCurrentUser(data.user);
      }
    } catch {}
  }, []);

  const fetchUsers = useCallback(async () => {
    try {
      const res = await fetch('/api/users');
      const data = await res.json();
      if (data.status === 'success') setAllUsers(data.users || []);
    } catch {}
  }, []);

  const createUser = async () => {
    const { username, password, role, teamMemberName } = newUserForm;
    if (!username.trim() || !password) {
      showToast('Username and password are required', 'error');
      return;
    }
    if (role === 'team' && !teamMemberName.trim()) {
      showToast('Select a team member for team role', 'error');
      return;
    }
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password, role, teamMemberName: teamMemberName.trim() }),
      });
      const data = await res.json();
      if (data.status === 'success') {
        showToast(`User "${data.user.username}" created`);
        setNewUserForm({ username: '', password: '', role: 'user', teamMemberName: '' });
        fetchUsers();
      } else {
        showToast(data.message || 'Failed to create user', 'error');
      }
    } catch {
      showToast('Error creating user', 'error');
    }
  };

  const deleteUser = async (id, username) => {
    if (!confirm(`Delete user "${username}"?`)) return;
    try {
      const res = await fetch(`/api/users?id=${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.status === 'success') {
        showToast(`User "${username}" deleted`);
        fetchUsers();
      } else {
        showToast(data.message || 'Failed to delete user', 'error');
      }
    } catch {
      showToast('Error deleting user', 'error');
    }
  };

  const alUrlCount = alUrls.split('\n').filter((l) => l.trim()).length;

  const openAssignLeads = () => {
    setShowAssignLeads(true);
    setAlTab('assign');
    setAlResult(null);
    setAlUrls('');
    setAlTeam('');
    setAlCopied(false);
  };

  const handleBulkAssign = async () => {
    const lines = alUrls.split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) { showToast('Paste at least one LinkedIn URL', 'error'); return; }
    if (lines.length > 100) { showToast('Maximum 100 URLs allowed', 'error'); return; }
    if (!alTeam) { showToast('Select a team member', 'error'); return; }

    setAlSubmitting(true);
    setAlResult(null);
    try {
      const res = await fetch('/api/assign-leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ urls: lines, assignTo: alTeam }),
      });
      const data = await res.json();
      if (data.status === 'success') {
        setAlResult(data.result);
        fetchDocuments();
        showToast(`Assigned ${data.result.summary.assigned} lead${data.result.summary.assigned !== 1 ? 's' : ''}`);
      } else {
        showToast(data.message || 'Failed to assign', 'error');
      }
    } catch {
      showToast('Error assigning leads', 'error');
    } finally {
      setAlSubmitting(false);
    }
  };

  const fetchAssignHistory = async () => {
    setAlHistoryLoading(true);
    try {
      const res = await fetch('/api/assign-leads');
      const data = await res.json();
      if (data.status === 'success') setAlHistory(data.history || []);
    } catch {
      showToast('Failed to load history', 'error');
    } finally {
      setAlHistoryLoading(false);
    }
  };

  const copyNotFound = (urls) => {
    navigator.clipboard.writeText(urls.join('\n')).then(() => {
      setAlCopied(true);
      showToast('Not-found URLs copied!');
      setTimeout(() => setAlCopied(false), 2000);
    });
  };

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

  const fetchAnalyticsSummary = useCallback(async () => {
    try {
      const res = await fetch('/api/analytics');
      const data = await res.json();
      if (data.analytics) {
        const map = {};
        data.analytics.forEach((a) => {
          map[a.slug] = a;
        });
        setAnalyticsMap(map);
      }
    } catch {}
  }, []);

  const fetchTeam = useCallback(async () => {
    try {
      const res = await fetch('/api/team');
      const data = await res.json();
      setTeamMembers(data.members || []);
    } catch {}
  }, []);

  const fetchNotesPreviews = useCallback(async () => {
    try {
      const res = await fetch('/api/notes');
      const data = await res.json();
      if (data.previews) {
        const map = {};
        data.previews.forEach((p) => { map[p.docId] = p; });
        setNotesMap(map);
      }
    } catch {}
  }, []);

  const addTeamMember = async () => {
    if (!newMemberName.trim()) return;
    try {
      const res = await fetch('/api/team', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newMemberName.trim() }),
      });
      const data = await res.json();
      if (data.status === 'success') {
        showToast(`Added ${data.member.name} to team`);
        setNewMemberName('');
        fetchTeam();
      } else {
        showToast(data.message || 'Failed to add', 'error');
      }
    } catch {
      showToast('Error adding team member', 'error');
    }
  };

  const removeTeamMember = async (id, name) => {
    if (!confirm(`Remove "${name}" from team?`)) return;
    try {
      const res = await fetch(`/api/team?id=${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.status === 'success') {
        showToast(`Removed ${name}`);
        fetchTeam();
      } else {
        showToast('Failed to remove', 'error');
      }
    } catch {
      showToast('Error removing member', 'error');
    }
  };

  const openNotes = async (doc) => {
    setShowNotes(doc);
    setOpenMenuId(null);
    setNotesLoading(true);
    setNotes([]);
    setNewNote('');
    try {
      const res = await fetch(`/api/notes?docId=${doc.id}`);
      const data = await res.json();
      setNotes(data.notes || []);
    } catch {
      showToast('Failed to load notes', 'error');
    } finally {
      setNotesLoading(false);
    }
  };

  const addNote = async () => {
    if (!showNotes || !newNote.trim()) return;
    try {
      const res = await fetch('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ docId: showNotes.id, text: newNote.trim() }),
      });
      const data = await res.json();
      if (data.status === 'success') {
        setNotes([data.note, ...notes]);
        setNewNote('');
        fetchNotesPreviews();
      } else {
        showToast('Failed to add note', 'error');
      }
    } catch {
      showToast('Error adding note', 'error');
    }
  };

  const deleteNote = async (noteId) => {
    try {
      const res = await fetch(`/api/notes?id=${noteId}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.status === 'success') {
        setNotes(notes.filter((n) => n.id !== noteId));
        fetchNotesPreviews();
      }
    } catch {
      showToast('Error deleting note', 'error');
    }
  };

  const openAnalytics = async (doc) => {
    setShowAnalytics(doc);
    setAnalyticsLoading(true);
    setAnalyticsData(null);
    try {
      const res = await fetch(`/api/analytics/${doc.slug}`);
      const data = await res.json();
      setAnalyticsData(data);
    } catch {
      showToast('Failed to load analytics', 'error');
    } finally {
      setAnalyticsLoading(false);
    }
  };

  useEffect(() => {
    Promise.all([fetchCurrentUser(), fetchDocuments(), fetchAnalyticsSummary(), fetchTeam(), fetchNotesPreviews()]);
  }, [fetchCurrentUser, fetchDocuments, fetchAnalyticsSummary, fetchTeam, fetchNotesPreviews]);

  useEffect(() => {
    const handleClickOutside = () => { setOpenMenuId(null); setShowSettings(false); };
    if (openMenuId || showSettings) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [openMenuId, showSettings]);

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

  const openPreview = async (doc) => {
    setShowPreview(doc);
    setPreviewLoading(true);
    setPreviewHtml('');
    try {
      const res = await fetch(`/api/documents/${doc.id}`);
      const data = await res.json();
      setPreviewHtml(data.document?.html || '<p>No content</p>');
    } catch {
      setPreviewHtml('<p>Failed to load preview</p>');
    } finally {
      setPreviewLoading(false);
    }
  };

  const downloadPdf = async (doc) => {
    setOpenMenuId(null);
    showToast('Preparing PDF...');
    try {
      const res = await fetch(`/api/documents/${doc.id}`);
      const data = await res.json();
      const html = data.document?.html;
      if (!html) { showToast('No content to export', 'error'); return; }

      const printWindow = window.open('', '_blank');
      if (!printWindow) { showToast('Pop-up blocked — please allow pop-ups', 'error'); return; }

      printWindow.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${doc.name}</title><style>@media print{body{margin:0;padding:20px}}</style></head><body>${html}</body></html>`);
      printWindow.document.close();
      printWindow.onafterprint = () => printWindow.close();
      setTimeout(() => printWindow.print(), 400);
    } catch {
      showToast('Failed to generate PDF', 'error');
    }
  };

  const copyLink = (slug) => {
    const url = `${window.location.origin}/${slug}`;
    navigator.clipboard.writeText(url).then(() => {
      showToast('Link copied to clipboard!');
    });
  };

  const [assignPopup, setAssignPopup] = useState(null);
  const [assignName, setAssignName] = useState('');

  const openAssignPopup = (doc) => {
    setAssignPopup(doc);
    setAssignName(doc.assignedTo || '');
  };

  const handleAssign = async () => {
    if (!assignPopup) return;
    try {
      const res = await fetch(`/api/documents/${assignPopup.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assignedTo: assignName.trim() }),
      });
      const data = await res.json();
      if (data.status === 'success') {
        showToast(assignName.trim() ? `Assigned to ${assignName.trim()}` : 'Assignment removed');
        setAssignPopup(null);
        setAssignName('');
        fetchDocuments();
      } else {
        showToast('Failed to assign', 'error');
      }
    } catch {
      showToast('Error assigning lead', 'error');
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth', { method: 'DELETE' });
    window.location.href = '/login';
  };

  const filtered = documents
    .filter((d) => {
      if (isTeam && currentUser?.teamMemberName) {
        if (d.assignedTo !== currentUser.teamMemberName) return false;
      }

      const q = search.toLowerCase();
      const matchesSearch =
        d.name.toLowerCase().includes(q) ||
        d.slug.toLowerCase().includes(q) ||
        (d.assignedTo && d.assignedTo.toLowerCase().includes(q)) ||
        (d.email && d.email.toLowerCase().includes(q)) ||
        (d.linkedinUrl && d.linkedinUrl.toLowerCase().includes(q));
      const matchesAssignee =
        !filterAssignee ||
        (filterAssignee === '__unassigned__' ? !d.assignedTo : d.assignedTo === filterAssignee);

      let matchesDate = true;
      if (filterDate) {
        const created = new Date(d.createdAt);
        const now = new Date();
        if (filterDate === 'today') {
          matchesDate = created.toDateString() === now.toDateString();
        } else if (filterDate === '7days') {
          const cutoff = new Date();
          cutoff.setDate(cutoff.getDate() - 7);
          matchesDate = created >= cutoff;
        } else if (filterDate === '30days') {
          const cutoff = new Date();
          cutoff.setDate(cutoff.getDate() - 30);
          matchesDate = created >= cutoff;
        } else if (filterDate === 'custom') {
          if (dateFrom) matchesDate = created >= new Date(dateFrom);
          if (dateTo) matchesDate = matchesDate && created <= new Date(dateTo + 'T23:59:59');
        }
      }

      const matchesIndustry =
        !filterIndustry ||
        (filterIndustry === '__none__' ? !d.industry : d.industry === filterIndustry);

      return matchesSearch && matchesAssignee && matchesDate && matchesIndustry;
    })
    .sort((a, b) => {
      if (sortBy === 'newest') return new Date(b.createdAt) - new Date(a.createdAt);
      if (sortBy === 'oldest') return new Date(a.createdAt) - new Date(b.createdAt);
      if (sortBy === 'views-desc') {
        return (analyticsMap[b.slug]?.totalViews || 0) - (analyticsMap[a.slug]?.totalViews || 0);
      }
      if (sortBy === 'views-asc') {
        return (analyticsMap[a.slug]?.totalViews || 0) - (analyticsMap[b.slug]?.totalViews || 0);
      }
      if (sortBy === 'name-asc') return a.name.localeCompare(b.name);
      if (sortBy === 'name-desc') return b.name.localeCompare(a.name);
      return 0;
    });

  const hasActiveFilter = search || filterAssignee || filterDate || filterIndustry;
  const displayed = hasActiveFilter ? filtered : filtered.slice(0, displayLimit);
  const hasMore = !hasActiveFilter && filtered.length > displayLimit;

  const visibleDocs = isTeam && currentUser?.teamMemberName
    ? documents.filter((d) => d.assignedTo === currentUser.teamMemberName)
    : documents;

  const recentCount = visibleDocs.filter((d) => {
    const created = new Date(d.createdAt);
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    return created > weekAgo;
  }).length;

  const todayCount = visibleDocs.filter((d) => {
    const created = new Date(d.createdAt);
    const today = new Date();
    return created.toDateString() === today.toDateString();
  }).length;

  return (
    <div className="app-wrapper">
      {/* Top Nav */}
      <nav className="top-nav">
        <div className="nav-brand">
          {isAdmin && (
            <a href="/" className="nav-back" title="Back to Hub">←</a>
          )}
          <img className="nav-logo" src="/gozen-logo.png" alt="Gozen" />
          <div>
            <div className="nav-title">Document Hub</div>
            <div className="nav-subtitle">Growth Plan Manager</div>
          </div>
        </div>
        <div className="nav-actions">
          {currentUser && (
            <span className={`role-badge role-${currentUser.role}`}>
              {currentUser.role === 'admin' ? '🛡️' : currentUser.role === 'team' ? '👤' : '👁'}{' '}
              {currentUser.username}
              <span className="role-tag">{currentUser.role}</span>
            </span>
          )}
          {isAdmin && (
            <button className="btn btn-accent" onClick={openAssignLeads} title="Bulk Assign Leads">
              🎯 Assign Leads
            </button>
          )}
          {isAdmin && (
            <button className="btn btn-primary" onClick={() => setShowModal(true)}>
              <span>＋</span> New Document
            </button>
          )}
          {isAdmin && (
            <div className="settings-menu-wrapper">
              <button
                className="btn btn-ghost"
                onClick={(e) => { e.stopPropagation(); setShowSettings(!showSettings); }}
                title="Settings"
              >
                ⚙️ Settings
              </button>
              {showSettings && (
                <div className="settings-dropdown">
                  <button onClick={() => { setShowApiDocs(true); setShowSettings(false); }}>
                    📘 API Documentation
                  </button>
                  <button onClick={() => { setShowTeamModal(true); setShowSettings(false); }}>
                    👥 Team Members
                  </button>
                  <button onClick={() => { setShowUsersModal(true); fetchUsers(); setShowSettings(false); }}>
                    🔑 User Management
                  </button>
                </div>
              )}
            </div>
          )}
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
            <div className="stat-value">{visibleDocs.length}</div>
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
            <div className="stat-icon orange">👁</div>
            <div className="stat-value">
              {visibleDocs.reduce((s, d) => s + (analyticsMap[d.slug]?.totalViews || 0), 0)}
            </div>
            <div className="stat-label">Total Views</div>
          </div>
        </div>

        {/* Section Header */}
        <div className="section-header">
          <h2 className="section-title">
            {isTeam ? `My Assigned Leads` : 'All Documents'}
          </h2>
          {isViewOnly && (
            <span className="view-only-badge">👁 View Only</span>
          )}
        </div>

        {/* Toolbar */}
        <div className="toolbar">
          <div className="search-wrapper">
            <span className="search-icon">🔍</span>
            <input
              type="text"
              className="search-input"
              placeholder="Search by name, path, assignee, email, or LinkedIn..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="toolbar-select"
            value={filterAssignee}
            onChange={(e) => setFilterAssignee(e.target.value)}
          >
            <option value="">All Assignees</option>
            <option value="__unassigned__">Unassigned</option>
            {teamMembers.map((m) => (
              <option key={m.id} value={m.name}>{m.name}</option>
            ))}
          </select>
          <select
            className="toolbar-select"
            value={filterIndustry}
            onChange={(e) => setFilterIndustry(e.target.value)}
          >
            <option value="">All Industries</option>
            <option value="__none__">No Industry</option>
            {[...new Set(documents.map((d) => d.industry).filter(Boolean))].sort().map((ind) => (
              <option key={ind} value={ind}>{ind}</option>
            ))}
          </select>
          <select
            className="toolbar-select"
            value={filterDate}
            onChange={(e) => setFilterDate(e.target.value)}
          >
            <option value="">All Time</option>
            <option value="today">Today</option>
            <option value="7days">Last 7 Days</option>
            <option value="30days">Last 30 Days</option>
            <option value="custom">Custom Range</option>
          </select>
          <select
            className="toolbar-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="views-desc">Most Views</option>
            <option value="views-asc">Least Views</option>
            <option value="name-asc">Name A-Z</option>
            <option value="name-desc">Name Z-A</option>
          </select>
          <button className="btn btn-ghost" onClick={() => { fetchDocuments(); fetchAnalyticsSummary(); }}>
            ↻ Refresh
          </button>
        </div>
        {filterDate === 'custom' && (
          <div className="toolbar-date-range">
            <label className="date-range-label">From:</label>
            <input
              type="date"
              className="toolbar-date-input"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
            <label className="date-range-label">To:</label>
            <input
              type="date"
              className="toolbar-date-input"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
            />
            {(dateFrom || dateTo) && (
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => { setDateFrom(''); setDateTo(''); }}
              >
                Clear
              </button>
            )}
          </div>
        )}

        {/* Table */}
        {loading ? (
          <div className="empty-state">
            <div className="spinner" style={{ margin: '0 auto' }}></div>
          </div>
        ) : displayed.length === 0 ? (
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
              {!search && isAdmin && (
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
                  <th>Assigned To</th>
                  <th>Path</th>
                  <th>Views</th>
                  <th>Dwell</th>
                  <th>Read %</th>
                  <th>Last Viewed</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {displayed.map((doc) => (
                  <tr key={doc.id}>
                    <td>
                      <div className="doc-name-cell">
                        <div className="doc-name-row">
                          <span className="doc-name">{doc.name}</span>
                          {doc.email && (
                            <span className="doc-contact-icon" title={doc.email} onClick={() => { navigator.clipboard.writeText(doc.email); showToast('Email copied!'); }}>✉</span>
                          )}
                          {doc.linkedinUrl && (
                            <a href={doc.linkedinUrl} target="_blank" rel="noopener noreferrer" className="doc-contact-icon linkedin" title="LinkedIn">in</a>
                          )}
                        </div>
                        {notesMap[doc.id] && (
                          <span
                            className="doc-note-preview"
                            onClick={() => openNotes(doc)}
                            title={notesMap[doc.id].latestNote}
                          >
                            📝 {notesMap[doc.id].latestNote.length > 40
                              ? notesMap[doc.id].latestNote.substring(0, 40) + '…'
                              : notesMap[doc.id].latestNote}
                            {notesMap[doc.id].count > 1 && (
                              <span className="doc-note-count">+{notesMap[doc.id].count - 1}</span>
                            )}
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      {doc.assignedTo ? (
                        <span
                          className={`assigned-badge${isAdmin ? '' : ' no-click'}`}
                          onClick={isAdmin ? () => openAssignPopup(doc) : undefined}
                          title={doc.assignedAt ? `Assigned on ${new Date(doc.assignedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}` : ''}
                        >
                          👤 {doc.assignedTo}
                        </span>
                      ) : isAdmin ? (
                        <button
                          className="btn btn-ghost btn-sm assign-btn"
                          onClick={() => openAssignPopup(doc)}
                        >
                          + Assign
                        </button>
                      ) : (
                        <span className="text-muted-sm">—</span>
                      )}
                    </td>
                    <td>
                      <span className="doc-slug">/{doc.slug}</span>
                    </td>
                    <td>
                      <span className={`analytics-badge views${
                        (analyticsMap[doc.slug]?.totalViews || 0) >= 10 ? ' hot' :
                        (analyticsMap[doc.slug]?.totalViews || 0) >= 3 ? ' warm' : ''
                      }`}>
                        {analyticsMap[doc.slug]?.totalViews || 0}
                      </span>
                    </td>
                    <td>
                      <span className="analytics-badge time">
                        {formatDuration(analyticsMap[doc.slug]?.avgTimeOnPage || 0)}
                      </span>
                    </td>
                    <td>
                      {(() => {
                        const pct = analyticsMap[doc.slug]?.maxScrollPercent || 0;
                        return (
                          <div className="scroll-progress-wrapper" title={`Max scroll: ${pct}%`}>
                            <div className="scroll-progress-bar">
                              <div
                                className={`scroll-progress-fill${pct >= 80 ? ' full' : pct >= 40 ? ' mid' : ''}`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className={`scroll-progress-text${pct >= 80 ? ' full' : pct >= 40 ? ' mid' : ''}`}>{pct}%</span>
                          </div>
                        );
                      })()}
                    </td>
                    <td>
                      {analyticsMap[doc.slug]?.lastViewedAt ? (
                        <span className="last-viewed-badge" title={new Date(analyticsMap[doc.slug].lastViewedAt).toLocaleString()}>
                          {timeAgo(analyticsMap[doc.slug].lastViewedAt)}
                        </span>
                      ) : (
                        <span className="last-viewed-badge none">Never</span>
                      )}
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
                      <div className="doc-actions">
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => window.open(`/${doc.slug}`, '_blank')}
                          title="Open document"
                        >
                          🔗
                        </button>
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => copyLink(doc.slug)}
                          title="Copy link"
                        >
                          📋
                        </button>
                        <div className="kebab-menu-wrapper">
                          <button
                            className="btn btn-ghost btn-sm kebab-btn"
                            onClick={(e) => { e.stopPropagation(); setOpenMenuId(openMenuId === doc.id ? null : doc.id); }}
                            title="More actions"
                          >
                            ⋮
                          </button>
                          {openMenuId === doc.id && (
                            <div className="kebab-dropdown">
                              {!isViewOnly && (
                                <button onClick={() => { openNotes(doc); }}>
                                  📝 Notes
                                </button>
                              )}
                              <button onClick={() => { openPreview(doc); setOpenMenuId(null); }}>
                                👁 Preview
                              </button>
                              <button onClick={() => { openAnalytics(doc); setOpenMenuId(null); }}>
                                📊 Analytics
                              </button>
                              <button onClick={() => downloadPdf(doc)}>
                                📥 Download PDF
                              </button>
                              {isAdmin && (
                                <button onClick={() => { openAssignPopup(doc); setOpenMenuId(null); }}>
                                  👤 Assign
                                </button>
                              )}
                              {isAdmin && (
                                <>
                                  <div className="kebab-divider"></div>
                                  <button className="kebab-danger" onClick={() => { handleDelete(doc.id, doc.name); setOpenMenuId(null); }}>
                                    🗑 Delete
                                  </button>
                                </>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {hasMore && (
              <div className="load-more-row">
                <button
                  className="btn btn-ghost load-more-btn"
                  onClick={() => setDisplayLimit((prev) => prev + 200)}
                >
                  Load More ({filtered.length - displayLimit} remaining)
                </button>
                <span className="load-more-count">
                  Showing {displayLimit} of {filtered.length}
                </span>
              </div>
            )}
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
              {previewLoading ? (
                <div className="empty-state" style={{ padding: '40px 0' }}>
                  <div className="spinner" style={{ margin: '0 auto' }}></div>
                </div>
              ) : (
                <div
                  className="preview-frame"
                  dangerouslySetInnerHTML={{ __html: previewHtml }}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Assign Modal */}
      {assignPopup && (
        <div className="modal-overlay" onClick={() => setAssignPopup(null)}>
          <div
            className="modal assign-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h2>Assign Lead</h2>
              <button
                className="modal-close"
                onClick={() => setAssignPopup(null)}
              >
                ✕
              </button>
            </div>
            <div className="modal-body">
              <p className="assign-doc-name">
                Document: <strong>{assignPopup.name}</strong>
              </p>
              <div className="form-group">
                <label className="form-label">Assign To</label>
                {teamMembers.length > 0 ? (
                  <div className="assign-select-wrapper">
                    <select
                      className="form-select"
                      value={assignName}
                      onChange={(e) => setAssignName(e.target.value)}
                    >
                      <option value="">— Select a person —</option>
                      {teamMembers.map((m) => (
                        <option key={m.id} value={m.name}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div className="assign-empty-team">
                    <p>No team members added yet.</p>
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => {
                        setAssignPopup(null);
                        setShowTeamModal(true);
                      }}
                    >
                      👥 Add Team Members
                    </button>
                  </div>
                )}
                <p className="form-hint">
                  Pick a team member or <button type="button" className="link-btn" onClick={() => { setAssignPopup(null); setShowTeamModal(true); }}>manage your team</button>
                </p>
              </div>
            </div>
            <div className="modal-footer">
              <button
                className="btn btn-ghost"
                onClick={() => setAssignPopup(null)}
              >
                Cancel
              </button>
              {assignPopup.assignedTo && (
                <button
                  className="btn btn-danger"
                  onClick={() => {
                    setAssignName('');
                    setTimeout(() => handleAssign(), 0);
                  }}
                >
                  Unassign
                </button>
              )}
              <button className="btn btn-primary" onClick={handleAssign}>
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Team Management Modal */}
      {showTeamModal && (
        <div className="modal-overlay" onClick={() => setShowTeamModal(false)}>
          <div
            className="modal team-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h2>👥 Team Members</h2>
              <button
                className="modal-close"
                onClick={() => setShowTeamModal(false)}
              >
                ✕
              </button>
            </div>
            <div className="modal-body">
              <div className="team-add-row">
                <input
                  type="text"
                  className="form-input"
                  placeholder="Enter name (e.g. Sarah, John)"
                  value={newMemberName}
                  onChange={(e) => setNewMemberName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') addTeamMember();
                  }}
                  autoFocus
                />
                <button className="btn btn-primary" onClick={addTeamMember}>
                  Add
                </button>
              </div>

              {teamMembers.length === 0 ? (
                <div className="empty-state" style={{ padding: '30px 0' }}>
                  <div className="empty-icon">👤</div>
                  <div className="empty-title">No team members yet</div>
                  <div className="empty-desc">Add people above to assign leads to them</div>
                </div>
              ) : (
                <div className="team-list">
                  {teamMembers.map((m) => (
                    <div key={m.id} className="team-member-row">
                      <div className="team-member-info">
                        <span className="team-member-avatar">
                          {m.name.charAt(0).toUpperCase()}
                        </span>
                        <span className="team-member-name">{m.name}</span>
                      </div>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => removeTeamMember(m.id, m.name)}
                        title="Remove"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button
                className="btn btn-ghost"
                onClick={() => setShowTeamModal(false)}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Analytics Modal */}
      {showAnalytics && (
        <div
          className="modal-overlay"
          onClick={() => setShowAnalytics(null)}
        >
          <div
            className="modal analytics-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h2>📊 Analytics: {showAnalytics.name}</h2>
              <button
                className="modal-close"
                onClick={() => setShowAnalytics(null)}
              >
                ✕
              </button>
            </div>
            <div className="modal-body">
              {analyticsLoading ? (
                <div className="empty-state">
                  <div className="spinner" style={{ margin: '0 auto' }}></div>
                  <p style={{ marginTop: 12, color: 'var(--text-muted)' }}>Loading analytics...</p>
                </div>
              ) : analyticsData && analyticsData.summary ? (
                <>
                  <div className="analytics-summary-grid">
                    <div className="analytics-summary-card">
                      <div className="analytics-summary-value">{analyticsData.summary.totalViews}</div>
                      <div className="analytics-summary-label">Total Views</div>
                    </div>
                    <div className="analytics-summary-card">
                      <div className="analytics-summary-value">{analyticsData.summary.uniqueVisitors}</div>
                      <div className="analytics-summary-label">Unique IPs</div>
                    </div>
                    <div className="analytics-summary-card">
                      <div className="analytics-summary-value">{analyticsData.summary.uniqueSessions}</div>
                      <div className="analytics-summary-label">Sessions</div>
                    </div>
                    <div className="analytics-summary-card">
                      <div className="analytics-summary-value">{formatDuration(analyticsData.summary.totalTimeOnPage)}</div>
                      <div className="analytics-summary-label">Total Read Time</div>
                    </div>
                    <div className="analytics-summary-card">
                      <div className="analytics-summary-value">{formatDuration(analyticsData.summary.avgTimeOnPage)}</div>
                      <div className="analytics-summary-label">Avg. Read Time</div>
                    </div>
                    <div className="analytics-summary-card">
                      <div className="analytics-summary-value">{analyticsData.summary.maxScrollPercent || 0}%</div>
                      <div className="analytics-summary-label">Max Scrolled</div>
                    </div>
                    <div className="analytics-summary-card">
                      <div className="analytics-summary-value">{analyticsData.summary.avgScrollPercent || 0}%</div>
                      <div className="analytics-summary-label">Avg. Scrolled</div>
                    </div>
                    <div className="analytics-summary-card">
                      <div className="analytics-summary-value">
                        {analyticsData.summary.lastViewedAt
                          ? new Date(analyticsData.summary.lastViewedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
                          : '—'}
                      </div>
                      <div className="analytics-summary-label">Last Viewed</div>
                    </div>
                  </div>

                  {analyticsData.visitors && analyticsData.visitors.length > 0 ? (
                    <>
                      <h3 className="analytics-section-title">Visitors by IP</h3>
                      <div className="analytics-visitors-list">
                        {analyticsData.visitors.map((visitor, idx) => (
                          <div key={idx} className="analytics-visitor-card">
                            <div className="analytics-visitor-header">
                              <div className="analytics-visitor-ip">
                                <span className="analytics-ip-icon">{visitor.isInternal ? '🏢' : '🌐'}</span>
                                <span>{visitor.ip}</span>
                                {visitor.isInternal && <span className="analytics-tag internal">Office</span>}
                              </div>
                              <div className="analytics-visitor-tags">
                                <span className="analytics-tag">{visitor.browser}</span>
                                <span className="analytics-tag">{visitor.device}</span>
                              </div>
                            </div>
                            <div className="analytics-visitor-stats">
                              <span>{visitor.visitCount} visit{visitor.visitCount !== 1 ? 's' : ''}</span>
                              <span>·</span>
                              <span>{formatDuration(visitor.totalTime)} total read time</span>
                            </div>
                            <div className="analytics-visits-timeline">
                              {visitor.visits.map((visit, vIdx) => (
                                <div key={vIdx} className="analytics-visit-row">
                                  <span className="analytics-visit-dot"></span>
                                  <span className="analytics-visit-time">
                                    {new Date(visit.startedAt).toLocaleString('en-US', {
                                      month: 'short', day: 'numeric',
                                      hour: '2-digit', minute: '2-digit',
                                    })}
                                  </span>
                                  <span className="analytics-visit-duration">
                                    {formatDuration(visit.timeOnPage)}
                                  </span>
                                  <span className="analytics-visit-scroll">
                                    {visit.scrollPercent || 0}%
                                  </span>
                                  {visit.isActive && (
                                    <span className="analytics-active-badge">LIVE</span>
                                  )}
                                  {visit.referrer && (() => {
                                    try {
                                      return (
                                        <span className="analytics-referrer" title={visit.referrer}>
                                          via {new URL(visit.referrer).hostname}
                                        </span>
                                      );
                                    } catch {
                                      return null;
                                    }
                                  })()}
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <div className="empty-state" style={{ padding: '30px 0' }}>
                      <div className="empty-icon">👀</div>
                      <div className="empty-title">No views yet</div>
                      <div className="empty-desc">Share the document link to start tracking views</div>
                    </div>
                  )}
                </>
              ) : (
                <div className="empty-state" style={{ padding: '30px 0' }}>
                  <div className="empty-icon">👀</div>
                  <div className="empty-title">No analytics data</div>
                  <div className="empty-desc">Views will appear here once someone opens the document</div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Notes Modal */}
      {showNotes && (
        <div className="modal-overlay" onClick={() => setShowNotes(null)}>
          <div
            className="modal notes-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h2>📝 Notes: {showNotes.name}</h2>
              <button
                className="modal-close"
                onClick={() => setShowNotes(null)}
              >
                ✕
              </button>
            </div>
            <div className="modal-body">
              <div className="notes-input-row">
                <textarea
                  className="notes-textarea"
                  placeholder="Write a note..."
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      addNote();
                    }
                  }}
                />
                <button
                  className="btn btn-primary"
                  onClick={addNote}
                  disabled={!newNote.trim()}
                >
                  Add
                </button>
              </div>

              {notesLoading ? (
                <div className="empty-state" style={{ padding: '30px 0' }}>
                  <div className="spinner" style={{ margin: '0 auto' }}></div>
                </div>
              ) : notes.length === 0 ? (
                <div className="empty-state" style={{ padding: '30px 0' }}>
                  <div className="empty-icon">📝</div>
                  <div className="empty-title">No notes yet</div>
                  <div className="empty-desc">Add your first note above</div>
                </div>
              ) : (
                <div className="notes-list">
                  {notes.map((note) => (
                    <div key={note.id} className="note-card">
                      <div className="note-text">{note.text}</div>
                      <div className="note-footer">
                        <span className="note-time">
                          {new Date(note.createdAt).toLocaleString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                        <button
                          className="note-delete-btn"
                          onClick={() => deleteNote(note.id)}
                          title="Delete note"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* API Docs Modal */}
      {showApiDocs && (
        <div className="modal-overlay" onClick={() => setShowApiDocs(false)}>
          <div className="modal api-docs-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{ } API Documentation</h2>
              <button className="modal-close" onClick={() => setShowApiDocs(false)}>✕</button>
            </div>
            <div className="modal-body api-docs-body">

              <div className="api-section">
                <h3>Base URL</h3>
                <code className="api-url">{typeof window !== 'undefined' ? window.location.origin : ''}</code>
              </div>

              <div className="api-section">
                <h3>Documents</h3>

                <div className="api-endpoint">
                  <div className="api-method-line">
                    <span className="api-method post">POST</span>
                    <span className="api-path">/api/documents</span>
                  </div>
                  <p className="api-desc">Create or update a hosted document. If the hostpath already exists, the document is updated.</p>
                  <div className="api-detail-label">Request Body</div>
                  <pre className="api-code">{`{
  "name": "Hasan Legal",
  "documentHtml": "<h1>Growth Plan</h1>...",
  "hostpath": "hasan-legal",
  "email": "hasan@example.com",        // optional
  "linkedinUrl": "https://linkedin.com/in/hasan"  // optional
}`}</pre>
                  <div className="api-fields">
                    <div><strong>name</strong> <span className="required">required</span> — Person/company name</div>
                    <div><strong>documentHtml</strong> <span className="required">required</span> — Raw HTML content</div>
                    <div><strong>hostpath</strong> <span className="required">required</span> — URL path (auto-sanitized)</div>
                    <div><strong>email</strong> <span className="optional">optional</span> — Contact email</div>
                    <div><strong>linkedinUrl</strong> <span className="optional">optional</span> — LinkedIn profile URL</div>
                  </div>
                </div>

                <div className="api-endpoint">
                  <div className="api-method-line">
                    <span className="api-method get">GET</span>
                    <span className="api-path">/api/documents</span>
                  </div>
                  <p className="api-desc">List all documents (HTML content excluded for performance).</p>
                </div>

                <div className="api-endpoint">
                  <div className="api-method-line">
                    <span className="api-method get">GET</span>
                    <span className="api-path">/api/documents/:id</span>
                  </div>
                  <p className="api-desc">Get a single document by ID, including full HTML content.</p>
                </div>

                <div className="api-endpoint">
                  <div className="api-method-line">
                    <span className="api-method patch">PATCH</span>
                    <span className="api-path">/api/documents/:id</span>
                  </div>
                  <p className="api-desc">Update any fields on a document. All fields optional.</p>
                  <pre className="api-code">{`{
  "name": "...",  "html": "...",  "slug": "...",
  "email": "...",  "linkedinUrl": "...",  "assignedTo": "..."
}`}</pre>
                </div>

                <div className="api-endpoint">
                  <div className="api-method-line">
                    <span className="api-method delete">DELETE</span>
                    <span className="api-path">/api/documents/:id</span>
                  </div>
                  <p className="api-desc">Permanently delete a document.</p>
                </div>
              </div>

              <div className="api-section">
                <h3>Analytics & Tracking</h3>
                <p className="api-section-desc">Every document page has invisible tracking. Internal office IPs are automatically excluded from counts.</p>

                <div className="api-endpoint">
                  <div className="api-method-line">
                    <span className="api-method get">GET</span>
                    <span className="api-path">/api/analytics</span>
                  </div>
                  <p className="api-desc">Summary analytics for all documents — views, unique IPs, avg time, scroll %, last viewed.</p>
                </div>

                <div className="api-endpoint">
                  <div className="api-method-line">
                    <span className="api-method get">GET</span>
                    <span className="api-path">/api/analytics/:slug</span>
                  </div>
                  <p className="api-desc">Detailed analytics for a specific document with per-visitor breakdown including browser, device, scroll depth, referrer, and visit timeline.</p>
                  <pre className="api-code">{`Response includes:
  summary { totalViews, uniqueVisitors, avgTimeOnPage,
            maxScrollPercent, avgScrollPercent, ... }
  visitors [{ ip, browser, device, isInternal,
              visits [{ timeOnPage, scrollPercent, startedAt, ... }] }]`}</pre>
                </div>

                <div className="api-endpoint">
                  <div className="api-method-line">
                    <span className="api-method post">POST</span>
                    <span className="api-path">/api/track</span>
                  </div>
                  <p className="api-desc">Record a tracking event. Called automatically by the embedded tracker — you should not need to call this manually.</p>
                  <div className="api-fields">
                    <div><strong>eventType</strong> — <code>pageview</code>, <code>heartbeat</code> (every 30s), or <code>leave</code></div>
                    <div><strong>Captures:</strong> IP, user agent, referrer, active time, scroll %, visibility</div>
                  </div>
                </div>
              </div>

              <div className="api-section">
                <h3>Team Management</h3>

                <div className="api-endpoint">
                  <div className="api-method-line">
                    <span className="api-method get">GET</span>
                    <span className="api-path">/api/team</span>
                  </div>
                  <p className="api-desc">List all team members sorted by name.</p>
                </div>

                <div className="api-endpoint">
                  <div className="api-method-line">
                    <span className="api-method post">POST</span>
                    <span className="api-path">/api/team</span>
                  </div>
                  <p className="api-desc">Add a team member.</p>
                  <pre className="api-code">{`{ "name": "Sarah" }`}</pre>
                </div>

                <div className="api-endpoint">
                  <div className="api-method-line">
                    <span className="api-method delete">DELETE</span>
                    <span className="api-path">/api/team?id=&lt;member_id&gt;</span>
                  </div>
                  <p className="api-desc">Remove a team member by ID.</p>
                </div>
              </div>

              <div className="api-section">
                <h3>Notes</h3>

                <div className="api-endpoint">
                  <div className="api-method-line">
                    <span className="api-method get">GET</span>
                    <span className="api-path">/api/notes</span>
                  </div>
                  <p className="api-desc">Get latest note preview and count for every document.</p>
                </div>

                <div className="api-endpoint">
                  <div className="api-method-line">
                    <span className="api-method get">GET</span>
                    <span className="api-path">/api/notes?docId=&lt;id&gt;</span>
                  </div>
                  <p className="api-desc">Get all notes for a specific document, newest first.</p>
                </div>

                <div className="api-endpoint">
                  <div className="api-method-line">
                    <span className="api-method post">POST</span>
                    <span className="api-path">/api/notes</span>
                  </div>
                  <p className="api-desc">Add a note to a document.</p>
                  <pre className="api-code">{`{ "docId": "<document_id>", "text": "Sent follow-up email" }`}</pre>
                </div>

                <div className="api-endpoint">
                  <div className="api-method-line">
                    <span className="api-method delete">DELETE</span>
                    <span className="api-path">/api/notes?id=&lt;note_id&gt;</span>
                  </div>
                  <p className="api-desc">Delete a note by ID.</p>
                </div>
              </div>

              <div className="api-section">
                <h3>Authentication</h3>

                <div className="api-endpoint">
                  <div className="api-method-line">
                    <span className="api-method post">POST</span>
                    <span className="api-path">/api/auth</span>
                  </div>
                  <p className="api-desc">Login with password. Sets a 7-day auth cookie.</p>
                  <pre className="api-code">{`{ "password": "your-password" }`}</pre>
                </div>

                <div className="api-endpoint">
                  <div className="api-method-line">
                    <span className="api-method delete">DELETE</span>
                    <span className="api-path">/api/auth</span>
                  </div>
                  <p className="api-desc">Logout. Clears the auth cookie.</p>
                </div>

                <div className="api-endpoint">
                  <div className="api-method-line">
                    <span className="api-method get">GET</span>
                    <span className="api-path">/api/auth</span>
                  </div>
                  <p className="api-desc">Check authentication status.</p>
                </div>
              </div>

            </div>
          </div>
        </div>
      )}

      {/* User Management Modal (Admin only) */}
      {showUsersModal && isAdmin && (
        <div className="modal-overlay" onClick={() => setShowUsersModal(false)}>
          <div className="modal users-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>🔑 User Management</h2>
              <button className="modal-close" onClick={() => setShowUsersModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="user-create-form">
                <h3 className="user-form-title">Create New User</h3>
                <div className="user-form-grid">
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Username"
                    value={newUserForm.username}
                    onChange={(e) => setNewUserForm({ ...newUserForm, username: e.target.value })}
                  />
                  <input
                    type="password"
                    className="form-input"
                    placeholder="Password"
                    value={newUserForm.password}
                    onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })}
                  />
                  <select
                    className="form-select"
                    value={newUserForm.role}
                    onChange={(e) => setNewUserForm({ ...newUserForm, role: e.target.value, teamMemberName: '' })}
                  >
                    <option value="admin">Admin (Full Access)</option>
                    <option value="user">User (View Only)</option>
                    <option value="team">Team (Assigned Leads Only)</option>
                  </select>
                  {newUserForm.role === 'team' && (
                    <select
                      className="form-select"
                      value={newUserForm.teamMemberName}
                      onChange={(e) => setNewUserForm({ ...newUserForm, teamMemberName: e.target.value })}
                    >
                      <option value="">— Link to team member —</option>
                      {teamMembers.map((m) => (
                        <option key={m.id} value={m.name}>{m.name}</option>
                      ))}
                    </select>
                  )}
                </div>
                <button className="btn btn-primary" onClick={createUser} style={{ marginTop: 12 }}>
                  Create User
                </button>
              </div>

              <div className="users-divider"></div>

              <h3 className="user-form-title">All Users</h3>
              {allUsers.length === 0 ? (
                <div className="empty-state" style={{ padding: '20px 0' }}>
                  <div className="empty-title">No users found</div>
                </div>
              ) : (
                <div className="users-list">
                  {allUsers.map((u) => (
                    <div key={u.id} className="user-row">
                      <div className="user-row-info">
                        <span className="user-row-avatar">
                          {u.role === 'admin' ? '🛡️' : u.role === 'team' ? '👤' : '👁'}
                        </span>
                        <div>
                          <span className="user-row-name">{u.username}</span>
                          <span className={`user-role-tag role-${u.role}`}>{u.role}</span>
                          {u.teamMemberName && (
                            <span className="user-team-link">→ {u.teamMemberName}</span>
                          )}
                        </div>
                      </div>
                      {u.id !== currentUser?.id && (
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => deleteUser(u.id, u.username)}
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setShowUsersModal(false)}>Done</button>
            </div>
          </div>
        </div>
      )}

      {/* Assign Leads Modal */}
      {showAssignLeads && isAdmin && (
        <div className="modal-overlay" onClick={() => setShowAssignLeads(false)}>
          <div className="modal al-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>🎯 Assign Leads</h2>
              <button className="modal-close" onClick={() => setShowAssignLeads(false)}>✕</button>
            </div>

            {/* Tabs */}
            <div className="al-tabs">
              <button
                className={`al-tab${alTab === 'assign' ? ' active' : ''}`}
                onClick={() => setAlTab('assign')}
              >
                Assign
              </button>
              <button
                className={`al-tab${alTab === 'history' ? ' active' : ''}`}
                onClick={() => { setAlTab('history'); fetchAssignHistory(); }}
              >
                History
              </button>
            </div>

            <div className="modal-body">
              {alTab === 'assign' ? (
                <>
                  {!alResult ? (
                    <>
                      {/* Input Phase */}
                      <div className="form-group">
                        <label className="form-label">
                          LinkedIn URLs
                          <span className="al-url-counter">{alUrlCount}/100</span>
                        </label>
                        <textarea
                          className={`al-textarea${alUrlCount > 100 ? ' al-textarea-over' : ''}`}
                          placeholder={'Paste LinkedIn profile URLs here, one per line:\n\nhttps://linkedin.com/in/john-doe\nhttps://linkedin.com/in/jane-smith\nhttps://linkedin.com/in/alex-wilson'}
                          value={alUrls}
                          onChange={(e) => setAlUrls(e.target.value)}
                          rows={10}
                        />
                        {alUrlCount > 100 && (
                          <p className="al-over-limit">Limit exceeded — max 100 URLs per batch</p>
                        )}
                      </div>

                      <div className="form-group">
                        <label className="form-label">Assign To</label>
                        <select
                          className="form-select"
                          value={alTeam}
                          onChange={(e) => setAlTeam(e.target.value)}
                        >
                          <option value="">— Select team member —</option>
                          {teamMembers.map((m) => (
                            <option key={m.id} value={m.name}>{m.name}</option>
                          ))}
                        </select>
                      </div>

                      <button
                        className="btn btn-primary al-assign-btn"
                        onClick={handleBulkAssign}
                        disabled={alSubmitting || alUrlCount === 0 || alUrlCount > 100 || !alTeam}
                      >
                        {alSubmitting ? (
                          <><span className="spinner"></span> Matching & Assigning...</>
                        ) : (
                          <>🎯 Assign {alUrlCount > 0 ? `${alUrlCount} Lead${alUrlCount !== 1 ? 's' : ''}` : 'Leads'}</>
                        )}
                      </button>
                    </>
                  ) : (
                    <>
                      {/* Results Phase */}
                      <div className="al-results">
                        <div className="al-summary-grid">
                          <div className="al-summary-card al-summary-total">
                            <div className="al-summary-num">{alResult.summary.total}</div>
                            <div className="al-summary-label">Total Input</div>
                          </div>
                          <div className="al-summary-card al-summary-assigned">
                            <div className="al-summary-num">{alResult.summary.assigned}</div>
                            <div className="al-summary-label">Assigned</div>
                          </div>
                          <div className="al-summary-card al-summary-already">
                            <div className="al-summary-num">{alResult.summary.alreadyAssigned}</div>
                            <div className="al-summary-label">Already Assigned</div>
                          </div>
                          <div className="al-summary-card al-summary-notfound">
                            <div className="al-summary-num">{alResult.summary.notFound}</div>
                            <div className="al-summary-label">Not Found</div>
                          </div>
                        </div>

                        {alResult.assigned.length > 0 && (
                          <div className="al-result-section">
                            <h4 className="al-result-heading al-heading-success">
                              ✅ Successfully Assigned ({alResult.assigned.length})
                            </h4>
                            <div className="al-result-list">
                              {alResult.assigned.map((item, i) => (
                                <div key={i} className="al-result-item al-item-success">
                                  <span className="al-item-name">{item.name}</span>
                                  <span className="al-item-slug">/{item.slug}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {alResult.alreadyAssigned.length > 0 && (
                          <div className="al-result-section">
                            <h4 className="al-result-heading al-heading-info">
                              ℹ️ Already Assigned ({alResult.alreadyAssigned.length})
                            </h4>
                            <div className="al-result-list">
                              {alResult.alreadyAssigned.map((item, i) => (
                                <div key={i} className="al-result-item al-item-info">
                                  <span className="al-item-name">{item.name}</span>
                                  <span className="al-item-slug">/{item.slug}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {alResult.notFound.length > 0 && (
                          <div className="al-result-section">
                            <h4 className="al-result-heading al-heading-error">
                              ❌ Not Found ({alResult.notFound.length})
                            </h4>
                            <div className="al-notfound-box">
                              {alResult.notFound.map((url, i) => (
                                <div key={i} className="al-notfound-url">{url}</div>
                              ))}
                            </div>
                            <button
                              className={`btn al-copy-btn${alCopied ? ' al-copied' : ''}`}
                              onClick={() => copyNotFound(alResult.notFound)}
                            >
                              {alCopied ? '✅ Copied!' : '📋 Copy Not-Found URLs'}
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="al-actions-row">
                        <button className="btn btn-ghost" onClick={() => { setAlResult(null); setAlUrls(''); setAlTeam(''); setAlCopied(false); }}>
                          ↻ Assign More
                        </button>
                        <button className="btn btn-ghost" onClick={() => setShowAssignLeads(false)}>
                          Done
                        </button>
                      </div>
                    </>
                  )}
                </>
              ) : (
                <>
                  {/* History Tab */}
                  {alHistoryLoading ? (
                    <div className="empty-state" style={{ padding: '40px 0' }}>
                      <div className="spinner" style={{ margin: '0 auto' }}></div>
                      <p style={{ marginTop: 12, color: 'var(--text-muted)' }}>Loading history...</p>
                    </div>
                  ) : alHistory.length === 0 ? (
                    <div className="empty-state" style={{ padding: '40px 0' }}>
                      <div className="empty-icon">📋</div>
                      <div className="empty-title">No assignment history yet</div>
                      <div className="empty-desc">Bulk assignments will appear here</div>
                    </div>
                  ) : (
                    <div className="al-history-list">
                      {alHistory.map((h) => (
                        <div
                          key={h.id}
                          className={`al-history-card${alExpandedId === h.id ? ' expanded' : ''}`}
                          onClick={() => setAlExpandedId(alExpandedId === h.id ? null : h.id)}
                        >
                          <div className="al-history-top">
                            <div className="al-history-meta">
                              <span className="al-history-assignee">→ {h.assignedTo}</span>
                              <span className="al-history-by">by {h.assignedBy}</span>
                            </div>
                            <div className="al-history-stats">
                              <span className="al-history-badge al-hb-assigned">{h.assignedCount} assigned</span>
                              {h.alreadyAssignedCount > 0 && (
                                <span className="al-history-badge al-hb-already">{h.alreadyAssignedCount} already</span>
                              )}
                              {h.notFoundCount > 0 && (
                                <span className="al-history-badge al-hb-notfound">{h.notFoundCount} not found</span>
                              )}
                            </div>
                            <span className="al-history-time">
                              {new Date(h.createdAt).toLocaleString('en-US', {
                                month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
                              })}
                            </span>
                          </div>

                          {alExpandedId === h.id && (
                            <div className="al-history-detail" onClick={(e) => e.stopPropagation()}>
                              {h.assigned.length > 0 && (
                                <div className="al-hd-section">
                                  <div className="al-hd-label al-heading-success">✅ Assigned ({h.assigned.length})</div>
                                  {h.assigned.map((a, i) => (
                                    <div key={i} className="al-hd-row">
                                      <span>{a.name}</span>
                                      <span className="al-hd-url">{a.url}</span>
                                    </div>
                                  ))}
                                </div>
                              )}
                              {h.alreadyAssigned.length > 0 && (
                                <div className="al-hd-section">
                                  <div className="al-hd-label al-heading-info">ℹ️ Already Assigned ({h.alreadyAssigned.length})</div>
                                  {h.alreadyAssigned.map((a, i) => (
                                    <div key={i} className="al-hd-row">
                                      <span>{a.name}</span>
                                      <span className="al-hd-url">{a.url}</span>
                                    </div>
                                  ))}
                                </div>
                              )}
                              {h.notFound.length > 0 && (
                                <div className="al-hd-section">
                                  <div className="al-hd-label al-heading-error">❌ Not Found ({h.notFound.length})</div>
                                  {h.notFound.map((url, i) => (
                                    <div key={i} className="al-hd-row al-hd-notfound">{url}</div>
                                  ))}
                                  <button
                                    className="btn btn-ghost btn-sm al-hd-copy"
                                    onClick={(e) => { e.stopPropagation(); copyNotFound(h.notFound); }}
                                  >
                                    📋 Copy URLs
                                  </button>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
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
