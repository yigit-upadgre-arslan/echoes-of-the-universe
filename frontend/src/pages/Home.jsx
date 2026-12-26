import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

/* ─── Vinyl Record Module ─────────────────────────── */
function VinylModule({ onClick }) {
  return (
    <div
      className="module-card"
      onClick={onClick}
      role="button"
      tabIndex={0}
      aria-label="Prompt Üret"
      onKeyDown={e => e.key === 'Enter' && onClick()}
    >
      <div className="vinyl-wrapper">
        <img
          src="/plak.png"
          alt="Plak — Prompt Üret"
          className="vinyl-img"
          draggable={false}
        />

        {/* Burst hearts */}
        <div className="hearts-burst" aria-hidden="true">
          <span className="burst-heart">♥</span>
          <span className="burst-heart">💕</span>
          <span className="burst-heart">✦</span>
          <span className="burst-heart">♡</span>
          <span className="burst-heart">✶</span>
        </div>
      </div>
      <div className="module-label">Prompt Üret</div>
    </div>
  );
}

/* ─── Cassette Tape Module ────────────────────────── */
function CassetteModule({ onClick }) {
  return (
    <div
      className="module-card"
      onClick={onClick}
      role="button"
      tabIndex={0}
      aria-label="Müzik Ekle"
      onKeyDown={e => e.key === 'Enter' && onClick()}
    >
      <div className="cassette-wrapper">
        <img
          src="/kaset.png"
          alt="Kaset — Müzik Ekle"
          className="cassette-img"
          draggable={false}
        />

        {/* Burst hearts */}
        <div className="hearts-burst" aria-hidden="true">
          <span className="burst-heart">♪</span>
          <span className="burst-heart">♥</span>
          <span className="burst-heart">★</span>
          <span className="burst-heart">♫</span>
          <span className="burst-heart">💕</span>
        </div>
      </div>
      <div className="module-label">Müzik Ekle</div>
    </div>
  );
}

/* ─── Library Module ──────────────────────────────── */
function LibraryModule({ onClick, trackCount }) {
  return (
    <div
      className="module-card"
      onClick={onClick}
      role="button"
      tabIndex={0}
      aria-label="Vektör Kütüphane"
      onKeyDown={e => e.key === 'Enter' && onClick()}
    >
      <div className="album-wrapper">
        <img
          src="/kutup.png"
          alt="Kütüphane — Vektör Arşiv"
          className="album-img"
          draggable={false}
        />

        {/* Track count badge */}
        {trackCount > 0 && (
          <div style={{
            position: 'absolute',
            top: 8,
            right: 8,
            background: 'linear-gradient(135deg, var(--rose), var(--rose-dark))',
            color: 'var(--cream)',
            borderRadius: '20px',
            padding: '3px 10px',
            fontSize: '0.72rem',
            fontFamily: 'var(--font-mono)',
            fontWeight: '700',
            boxShadow: '0 2px 12px rgba(196,72,90,0.5)',
            letterSpacing: '0.05em',
          }}>
            {trackCount} ♪
          </div>
        )}

        {/* Burst hearts */}
        <div className="hearts-burst" aria-hidden="true">
          <span className="burst-heart">✦</span>
          <span className="burst-heart">♥</span>
          <span className="burst-heart">✧</span>
          <span className="burst-heart">♬</span>
          <span className="burst-heart">⋆</span>
        </div>
      </div>
      <div className="module-label">Vektör Kütüphane</div>
    </div>
  );
}

/* ─── Home Page ───────────────────────────────────── */
export default function Home() {
  const navigate = useNavigate();
  const [stats, setStats] = useState({ total_tracks: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/stats')
      .then(r => r.json())
      .then(d => { setStats(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  return (
    <div className="app-container" style={{ alignItems: 'center' }}>
      {/* ── Header ── */}
      <header className="retro-header" style={{ width: '100%' }}>
        <h1 id="main-title">Echoes of the Universe</h1>
        <div className="header-divider" />
        <p>Acoustic Vector Space &amp; Prompt Synthesis</p>
      </header>

      {/* ── Module Grid — Level Select Arc ── */}
      <nav className="modules-grid" aria-label="Navigation modules">
        <VinylModule onClick={() => navigate('/query')} />
        <CassetteModule onClick={() => navigate('/add')} />
        <LibraryModule onClick={() => navigate('/tracks')} trackCount={stats.total_tracks} />
      </nav>

      {/* ── Stats Ticker ── */}
      <div className="stats-bar" role="status" aria-live="polite">
        <div className="stats-dot" />
        {loading ? (
          <span>Yükleniyor…</span>
        ) : (
          <>
            <span className="stats-count">{stats.total_tracks}</span>
            <span>şarkı indekslendi</span>
          </>
        )}
        {!loading && stats.total_tracks < 5 && (
          <>
            <span style={{ color: 'var(--rose)' }}>·</span>
            <span style={{ color: 'var(--gold)', fontSize: '0.75rem' }}>
              Prompt üretmek için en az 5 kayıt gerekli
            </span>
          </>
        )}
      </div>
    </div>
  );
}
