import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import CopyButton from '../components/CopyButton';

const SORT_OPTIONS = [
  { value: 'date-desc', label: 'En Yeni ↓' },
  { value: 'date-asc',  label: 'En Eski ↑' },
  { value: 'name-asc',  label: 'A → Z' },
  { value: 'name-desc', label: 'Z → A' },
];

const FOLDER_COLORS = ['#c4485a','#e8957a','#8b5a9e','#f07040','#7090c0','#e0407a','#4a9e6b','#c0a030'];

const EMOJI_PALETTE = [
  '📁','🎵','🎸','🎤','🎹','🎻','🎧','💿','🌙','❤️','⭐','🔥',
  '🎺','🥁','🎷','🪗','🎶','🎼','🪕','🎙️',
  '💜','💖','🧡','💛','💚','💙','🤍','🖤',
  '🌊','🌸','🍂','❄️','☀️','🌈','✨','🦋',
  '🐱','🐺','🦅','🐉','👑','💎','🏔️','🌃',
];

export default function TrackList() {
  const [tracks, setTracks] = useState([]);
  const [folders, setFolders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('date-desc');
  const [selectedFolder, setSelectedFolder] = useState(null);
  const [expandedTrackId, setExpandedTrackId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editValue, setEditValue] = useState('');
  const [newFolderName, setNewFolderName] = useState('');
  const [showNewFolder, setShowNewFolder] = useState(false);
  const [assigningTrackId, setAssigningTrackId] = useState(null);

  // Drag state
  const [draggingTrackId, setDraggingTrackId] = useState(null);
  const [dragOverFolderId, setDragOverFolderId] = useState(null);

  // Folder editing state
  const [editingFolderId, setEditingFolderId] = useState(null);
  const [folderEditName, setFolderEditName] = useState('');
  const [folderEditIcon, setFolderEditIcon] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [tRes, fRes] = await Promise.all([
        fetch('/api/tracks').then(r => r.json()),
        fetch('/api/folders').then(r => r.json()),
      ]);
      setTracks(tRes.tracks || []);
      setFolders(fRes.folders || []);
    } catch (err) { setError(err.message); }
    setLoading(false);
  };

  /* ── Track Handlers ─────────────────────────── */
  const handleDelete = async (trackId) => {
    if (!window.confirm('Bu şarkıyı silmek istediğinize emin misiniz?')) return;
    setDeletingId(trackId);
    try {
      const res = await fetch(`/api/tracks/${trackId}`, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok && data.success) {
        setTracks(prev => prev.filter(t => t.id !== trackId));
        if (expandedTrackId === trackId) setExpandedTrackId(null);
      }
    } catch (err) { alert(err.message); }
    setDeletingId(null);
  };

  const startEditing = (track) => { setEditingId(track.id); setEditValue(track.track_name || ''); };
  const cancelEditing = () => { setEditingId(null); setEditValue(''); };

  const handleRename = async (trackId) => {
    try {
      const res = await fetch(`/api/tracks/${trackId}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ track_name: editValue.trim() }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setTracks(prev => prev.map(t => t.id === trackId ? { ...t, track_name: data.track_name } : t));
      }
    } catch (err) { alert(err.message); }
    setEditingId(null); setEditValue('');
  };

  const assignFolder = async (trackId, folderId) => {
    try {
      const res = await fetch(`/api/tracks/${trackId}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ folder_id: folderId }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setTracks(prev => prev.map(t => t.id === trackId ? { ...t, folder_id: data.folder_id } : t));
      }
    } catch (err) { alert(err.message); }
    setAssigningTrackId(null);
  };

  /* ── Folder Handlers ────────────────────────── */
  const createFolder = async () => {
    if (!newFolderName.trim()) return;
    const color = FOLDER_COLORS[folders.length % FOLDER_COLORS.length];
    try {
      const res = await fetch('/api/folders', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newFolderName.trim(), color, icon: '📁' }),
      });
      const data = await res.json();
      if (res.ok && data.success) setFolders(prev => [...prev, data.folder]);
    } catch (err) { alert(err.message); }
    setNewFolderName(''); setShowNewFolder(false);
  };

  const deleteFolder = async (folderId, e) => {
    e?.stopPropagation();
    if (!window.confirm('Klasörü silmek istediğinize emin misiniz?')) return;
    try {
      const res = await fetch(`/api/folders/${folderId}`, { method: 'DELETE' });
      if (res.ok) {
        setFolders(prev => prev.filter(f => f.id !== folderId));
        setTracks(prev => prev.map(t => t.folder_id === folderId ? { ...t, folder_id: '' } : t));
        if (selectedFolder === folderId) setSelectedFolder(null);
        if (editingFolderId === folderId) setEditingFolderId(null);
      }
    } catch (err) { alert(err.message); }
  };

  const startEditingFolder = (f, e) => {
    e?.stopPropagation();
    setEditingFolderId(f.id);
    setFolderEditName(f.name);
    setFolderEditIcon(f.icon || '📁');
    setShowEmojiPicker(false);
  };

  const saveFolderEdit = async () => {
    if (!editingFolderId) return;
    try {
      const res = await fetch(`/api/folders/${editingFolderId}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: folderEditName.trim() || 'Klasör', icon: folderEditIcon }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setFolders(prev => prev.map(f => f.id === editingFolderId ? { ...f, ...data.folder } : f));
      }
    } catch (err) { alert(err.message); }
    setEditingFolderId(null); setShowEmojiPicker(false);
  };

  /* ── Drag & Drop ────────────────────────────── */
  const onDragStart = (e, trackId) => {
    setDraggingTrackId(trackId);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', trackId);
  };

  const onDragEnd = () => {
    setDraggingTrackId(null);
    setDragOverFolderId(null);
  };

  const onFolderDragOver = (e, folderId) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverFolderId(folderId);
  };

  const onFolderDragLeave = () => {
    setDragOverFolderId(null);
  };

  const onFolderDrop = (e, folderId) => {
    e.preventDefault();
    const trackId = e.dataTransfer.getData('text/plain');
    if (trackId) assignFolder(trackId, folderId);
    setDraggingTrackId(null);
    setDragOverFolderId(null);
  };

  /* ── Filter + Sort ────────────────────────────── */
  const sortedTracks = useMemo(() => {
    let filtered = tracks.filter(track => {
      if (selectedFolder === '') { if (track.folder_id) return false; }
      else if (selectedFolder) { if (track.folder_id !== selectedFolder) return false; }
      const q = searchQuery.toLowerCase();
      if (q) {
        const nm = (track.track_name || '').toLowerCase().includes(q);
        const pm = (track.prompt || '').toLowerCase().includes(q);
        if (!nm && !pm) return false;
      }
      return true;
    });
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'date-desc': return (b.added_at || '').localeCompare(a.added_at || '');
        case 'date-asc': return (a.added_at || '').localeCompare(b.added_at || '');
        case 'name-asc': return (a.track_name || '').localeCompare(b.track_name || '', 'tr');
        case 'name-desc': return (b.track_name || '').localeCompare(a.track_name || '', 'tr');
        default: return 0;
      }
    });
    return filtered;
  }, [tracks, searchQuery, sortBy, selectedFolder]);

  const formatDate = (iso) => {
    if (!iso) return '—';
    try { return new Date(iso).toLocaleDateString('tr-TR', { day:'2-digit', month:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit' }); }
    catch { return '—'; }
  };

  const getFolderById = (id) => folders.find(f => f.id === id);

  const folderTrackCounts = useMemo(() => {
    const m = {};
    tracks.forEach(t => { if (t.folder_id) m[t.folder_id] = (m[t.folder_id] || 0) + 1; });
    return m;
  }, [tracks]);

  const unassignedCount = tracks.filter(t => !t.folder_id).length;

  return (
    <div className="app-container" style={{ maxWidth: '1100px' }}>
      <Link to="/" className="back-link">&larr; Ana Ekran</Link>

      <div style={{ display: 'flex', gap: '20px', flex: 1, minHeight: 0 }}>

        {/* ════════════════ SIDEBAR ════════════════ */}
        <div className="glass-card" style={{
          width: '240px', flexShrink: 0, padding: '16px',
          display: 'flex', flexDirection: 'column', gap: '6px',
          position: 'sticky', top: '20px', alignSelf: 'flex-start',
          maxHeight: 'calc(100vh - 120px)', overflowY: 'auto',
        }}>
          <div style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: '4px', fontFamily: 'var(--font-mono)' }}>
            Kütüphane
          </div>

          {/* All tracks */}
          <button type="button" onClick={() => { setSelectedFolder(null); setEditingFolderId(null); }} className="sidebar-item"
            onDragOver={e => onFolderDragOver(e, '__all')} onDragLeave={onFolderDragLeave}
            style={{
              background: selectedFolder === null ? 'rgba(196,72,90,0.12)' : dragOverFolderId === '__all' ? 'rgba(196,72,90,0.08)' : 'none',
              borderColor: selectedFolder === null ? 'rgba(196,72,90,0.3)' : dragOverFolderId === '__all' ? 'rgba(196,72,90,0.3)' : 'transparent',
              color: selectedFolder === null ? 'var(--cream)' : 'var(--text-muted)',
            }}>
            <span>🎼</span> <span style={{ flex: 1, textAlign: 'left' }}>Tümü</span>
            <span className="sidebar-count">{tracks.length}</span>
          </button>

          {/* Unassigned — drop target to remove from folder */}
          <button type="button" onClick={() => { setSelectedFolder(''); setEditingFolderId(null); }} className="sidebar-item"
            onDragOver={e => onFolderDragOver(e, '__unassigned')}
            onDragLeave={onFolderDragLeave}
            onDrop={e => onFolderDrop(e, '')}
            style={{
              background: selectedFolder === '' ? 'rgba(139,90,158,0.12)' : dragOverFolderId === '__unassigned' ? 'rgba(139,90,158,0.15)' : 'none',
              borderColor: selectedFolder === '' ? 'rgba(139,90,158,0.3)' : dragOverFolderId === '__unassigned' ? 'rgba(139,90,158,0.4)' : 'transparent',
              color: selectedFolder === '' ? 'var(--cream)' : 'var(--text-muted)',
              transition: 'all 0.15s ease',
            }}>
            <span>📎</span> <span style={{ flex: 1, textAlign: 'left' }}>Klasörsüz</span>
            <span className="sidebar-count">{unassignedCount}</span>
          </button>

          <div style={{ height: 1, background: 'rgba(240,160,172,0.08)', margin: '6px 0' }} />

          <div style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: '2px', fontFamily: 'var(--font-mono)' }}>
            Klasörler
          </div>

          {folders.map(f => (
            <div key={f.id}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <button type="button"
                  onClick={() => { setSelectedFolder(f.id); setEditingFolderId(null); }}
                  onDragOver={e => onFolderDragOver(e, f.id)}
                  onDragLeave={onFolderDragLeave}
                  onDrop={e => onFolderDrop(e, f.id)}
                  className={`sidebar-item${dragOverFolderId === f.id ? ' drag-over' : ''}`}
                  style={{
                    flex: 1,
                    background: dragOverFolderId === f.id ? `${f.color}25` : selectedFolder === f.id ? `${f.color}18` : 'none',
                    borderColor: dragOverFolderId === f.id ? `${f.color}80` : selectedFolder === f.id ? `${f.color}50` : 'transparent',
                    color: selectedFolder === f.id || dragOverFolderId === f.id ? 'var(--cream)' : 'var(--text-muted)',
                    transform: dragOverFolderId === f.id ? 'scale(1.03)' : 'none',
                    transition: 'all 0.15s ease',
                  }}>
                  <span>{f.icon || '📁'}</span>
                  <span style={{ flex: 1, textAlign: 'left', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.name}</span>
                  <span className="sidebar-count">{folderTrackCounts[f.id] || 0}</span>
                </button>
                <button type="button" onClick={e => startEditingFolder(f, e)} title="Düzenle" style={{
                  background: 'none', border: 'none', color: 'var(--text-dim)', cursor: 'pointer', fontSize: '0.65rem', padding: '2px', flexShrink: 0,
                }} onMouseEnter={e => e.target.style.color='var(--salmon)'} onMouseLeave={e => e.target.style.color='var(--text-dim)'}>⚙️</button>
                <button type="button" onClick={e => deleteFolder(f.id, e)} title="Sil" style={{
                  background: 'none', border: 'none', color: 'var(--text-dim)', cursor: 'pointer', fontSize: '0.65rem', padding: '2px', flexShrink: 0,
                }} onMouseEnter={e => e.target.style.color='var(--rose)'} onMouseLeave={e => e.target.style.color='var(--text-dim)'}>✕</button>
              </div>

              {/* Folder edit panel */}
              {editingFolderId === f.id && (
                <div className="folder-edit-panel">
                  <div style={{ display: 'flex', gap: '6px', alignItems: 'center', marginBottom: '8px' }}>
                    <button type="button" onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                      className="emoji-pick-btn" title="Emoji seç">
                      {folderEditIcon}
                    </button>
                    <input type="text" className="form-input" value={folderEditName}
                      onChange={e => setFolderEditName(e.target.value)}
                      onKeyDown={e => { if (e.key === 'Enter') saveFolderEdit(); if (e.key === 'Escape') setEditingFolderId(null); }}
                      style={{ fontSize: '0.82rem', padding: '5px 8px', flex: 1 }}
                    />
                  </div>

                  {/* Emoji picker grid */}
                  {showEmojiPicker && (
                    <div className="emoji-grid">
                      {EMOJI_PALETTE.map(em => (
                        <button key={em} type="button"
                          className={`emoji-cell${folderEditIcon === em ? ' active' : ''}`}
                          onClick={() => { setFolderEditIcon(em); setShowEmojiPicker(false); }}>
                          {em}
                        </button>
                      ))}
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                    <button type="button" className="tile-action-btn" onClick={() => setEditingFolderId(null)}>İptal</button>
                    <button type="button" className="btn btn-primary" onClick={saveFolderEdit} style={{ padding: '4px 12px', fontSize: '0.75rem' }}>Kaydet</button>
                  </div>
                </div>
              )}
            </div>
          ))}

          {/* New folder */}
          {showNewFolder ? (
            <div style={{ display: 'flex', gap: '4px', marginTop: '4px' }}>
              <input type="text" className="form-input" placeholder="Klasör adı..." value={newFolderName}
                onChange={e => setNewFolderName(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') createFolder(); if (e.key === 'Escape') setShowNewFolder(false); }}
                autoFocus style={{ fontSize: '0.8rem', padding: '6px 8px', flex: 1 }}
              />
              <button type="button" className="btn btn-primary" onClick={createFolder} style={{ padding: '4px 8px', fontSize: '0.75rem' }}>+</button>
            </div>
          ) : (
            <button type="button" onClick={() => setShowNewFolder(true)} className="sidebar-item" style={{
              color: 'var(--salmon)', borderColor: 'transparent', background: 'none', marginTop: '2px',
            }}>
              <span>＋</span> <span style={{ flex: 1, textAlign: 'left' }}>Yeni Klasör</span>
            </button>
          )}
        </div>

        {/* ════════════════ MAIN AREA ════════════════ */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="glass-card" style={{ padding: '20px' }}>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px', flexWrap: 'wrap' }}>
              <h2 style={{ margin: 0, fontSize: '1.3rem', flex: 1 }}>
                {selectedFolder === null ? '🎼 Tüm Şarkılar' :
                 selectedFolder === '' ? '📎 Klasörsüz' :
                 `${getFolderById(selectedFolder)?.icon || '📁'} ${getFolderById(selectedFolder)?.name || 'Klasör'}`}
              </h2>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                {sortedTracks.length} kayıt
              </span>
            </div>

            {/* Search + Sort */}
            <div style={{ display: 'flex', gap: '10px', marginBottom: '18px', flexWrap: 'wrap' }}>
              <input id="track-search" type="text" className="form-input" placeholder="Ara..." value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)} style={{ flex: '1 1 200px', fontSize: '0.88rem', padding: '8px 12px' }} />
              <select id="sort-select" value={sortBy} onChange={e => setSortBy(e.target.value)} style={{
                background: 'rgba(8,5,15,0.65)', border: '1px solid rgba(240,160,172,0.15)', borderRadius: 'var(--radius-sm)',
                color: 'var(--text-cream)', padding: '8px 12px', fontSize: '0.82rem', fontFamily: 'var(--font-sans)', cursor: 'pointer', outline: 'none',
              }}>
                {SORT_OPTIONS.map(o => <option key={o.value} value={o.value} style={{ background: '#0e0820' }}>{o.label}</option>)}
              </select>
            </div>

            {/* Drag hint */}
            {draggingTrackId && (
              <div style={{ textAlign: 'center', padding: '8px', marginBottom: '10px', fontSize: '0.75rem', color: 'var(--salmon)', fontFamily: 'var(--font-mono)', border: '1px dashed rgba(232,149,122,0.2)', borderRadius: '8px', background: 'rgba(232,149,122,0.04)' }}>
                🎯 Sola klasöre sürükleyip bırak
              </div>
            )}

            {/* Track grid */}
            {loading ? (
              <div className="status-container status-loading" style={{ justifyContent: 'center', padding: '30px' }}>
                <span className="spinner" /> Yükleniyor...
              </div>
            ) : error ? (
              <div className="status-container status-error"><span>✗</span> {error}</div>
            ) : sortedTracks.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px 20px', border: '1px dashed rgba(240,160,172,0.12)', borderRadius: '12px' }}>
                <p style={{ color: 'var(--text-muted)', marginBottom: '16px' }}>{searchQuery ? 'Sonuç bulunamadı.' : 'Bu klasörde henüz şarkı yok.'}</p>
                {!searchQuery && selectedFolder === null && <Link to="/add" className="btn btn-primary">➕ Şarkı Ekle</Link>}
              </div>
            ) : (
              <div className="track-grid">
                {sortedTracks.map(track => {
                  const folder = track.folder_id ? getFolderById(track.folder_id) : null;
                  const isExpanded = expandedTrackId === track.id;
                  const isAssigning = assigningTrackId === track.id;
                  const isDragging = draggingTrackId === track.id;
                  const vectorLength = track.embedding ? track.embedding.length : 0;

                  return (
                    <div key={track.id}
                      className={`track-tile${isExpanded ? ' expanded' : ''}${isDragging ? ' dragging' : ''}`}
                      draggable
                      onDragStart={e => onDragStart(e, track.id)}
                      onDragEnd={onDragEnd}
                    >
                      {/* Tile top — folder color strip */}
                      <div className="track-tile-strip" style={{ background: folder ? folder.color : 'rgba(240,160,172,0.15)' }} />

                      {/* Name row */}
                      <div style={{ padding: '14px 14px 0', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        {editingId === track.id ? (
                          <input type="text" className="form-input" value={editValue}
                            onChange={e => setEditValue(e.target.value)}
                            onKeyDown={e => { if (e.key === 'Enter') handleRename(track.id); if (e.key === 'Escape') cancelEditing(); }}
                            onBlur={() => handleRename(track.id)} autoFocus
                            style={{ fontSize: '0.95rem', padding: '4px 8px', fontWeight: 600, flex: 1 }}
                          />
                        ) : (
                          <>
                            <span style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--cream)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {track.track_name || 'Adsız'}
                            </span>
                            <button type="button" onClick={() => startEditing(track)} title="Düzenle" className="tile-icon-btn">✏️</button>
                          </>
                        )}
                      </div>

                      {/* Prompt preview */}
                      <div style={{ padding: '6px 14px', fontSize: '0.78rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: isExpanded ? 'normal' : 'nowrap', wordBreak: isExpanded ? 'break-all' : 'normal' }}>
                        {track.prompt}
                      </div>

                      {/* Meta line */}
                      <div style={{ padding: '0 14px 8px', display: 'flex', gap: '8px', alignItems: 'center', fontSize: '0.68rem', color: 'var(--text-dim)', fontFamily: 'var(--font-mono)', flexWrap: 'wrap' }}>
                        <span>{vectorLength}d</span>
                        {track.added_at && <span>📅 {formatDate(track.added_at).split(' ')[0]}</span>}
                        {folder && <span style={{ color: folder.color, fontWeight: 600 }}>{folder.icon} {folder.name}</span>}
                      </div>

                      {/* Action row */}
                      <div className="track-tile-actions">
                        <button type="button" onClick={() => setExpandedTrackId(isExpanded ? null : track.id)} className="tile-action-btn">
                          {isExpanded ? 'Gizle' : 'Detay'}
                        </button>
                        <button type="button" onClick={() => setAssigningTrackId(isAssigning ? null : track.id)} className="tile-action-btn" style={{ color: 'var(--salmon)' }}>
                          📁
                        </button>
                        <button type="button" onClick={() => handleDelete(track.id)} disabled={deletingId === track.id}
                          className="tile-action-btn" style={{ color: 'var(--rose)', marginLeft: 'auto' }}>
                          {deletingId === track.id ? '...' : '🗑️'}
                        </button>
                      </div>

                      {/* Folder assignment dropdown */}
                      {isAssigning && (
                        <div className="folder-assign-dropdown">
                          <button type="button" onClick={() => assignFolder(track.id, '')} className="folder-assign-opt"
                            style={{ color: !track.folder_id ? 'var(--cream)' : 'var(--text-muted)' }}>
                            📎 Klasörsüz
                            {!track.folder_id && <span style={{ marginLeft: 'auto', fontSize: '0.7rem' }}>✓</span>}
                          </button>
                          {folders.map(f => (
                            <button type="button" key={f.id} onClick={() => assignFolder(track.id, f.id)} className="folder-assign-opt"
                              style={{ color: track.folder_id === f.id ? 'var(--cream)' : 'var(--text-muted)' }}>
                              <span style={{ width: 6, height: 6, borderRadius: '50%', background: f.color, flexShrink: 0 }} />
                              {f.icon} {f.name}
                              {track.folder_id === f.id && <span style={{ marginLeft: 'auto', fontSize: '0.7rem' }}>✓</span>}
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Expanded detail panel */}
                      {isExpanded && (
                        <div style={{ padding: '12px 14px 14px', borderTop: '1px solid rgba(240,160,172,0.06)' }}>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                            <div>
                              <div className="detail-label">Stil Promptu</div>
                              <div style={{ fontSize: '0.85rem', fontFamily: 'var(--font-mono)', color: 'var(--cream)', lineHeight: 1.5, wordBreak: 'break-all' }}>
                                {track.prompt}
                              </div>
                            </div>
                            <div>
                              <div className="detail-label">Gemini Embedding — {vectorLength} boyut</div>
                              <div className="final-prompt-box" style={{ maxHeight: '120px', overflowY: 'auto', fontSize: '0.72rem', padding: '8px' }}>
                                [{track.embedding?.slice(0, 16).map(v => v.toFixed(5)).join(', ')}, ...]
                              </div>
                              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '6px' }}>
                                <CopyButton text={JSON.stringify(track.embedding)} />
                              </div>
                            </div>
                          </div>
                          {/* Extra metadata */}
                          <div style={{ marginTop: '10px', display: 'flex', gap: '16px', fontSize: '0.72rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', flexWrap: 'wrap' }}>
                            <span>ID: {track.id}</span>
                            {track.added_at && <span>Eklenme: {formatDate(track.added_at)}</span>}
                            <span>Klasör: {folder ? `${folder.icon} ${folder.name}` : 'Yok'}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
