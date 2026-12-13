(() => {
  if (window.__scempyyHudInit) return;
  window.__scempyyHudInit = true;
  const API = 'https://scempyy-cloud-backend.onrender.com';

  // #13 PWA Manifest + Service Worker registration
  if (!document.querySelector('link[rel="manifest"]')) {
    const m = document.createElement('link');
    m.rel = 'manifest'; m.href = '/manifest.json';
    document.head.appendChild(m);
  }
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }

  // #5 Visitor Analytics Beacon
  try {
    fetch(`${API}/api/analytics/hit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: location.pathname }),
      keepalive: true,
    }).catch(() => {});
  } catch (_) {}

  // #18 Site-Wide Theme Switcher
  const THEMES = {
    cyan: { name: 'Cyber Cyan', cyan: '#00f5d4', violet: '#8b5cf6' },
    crimson: { name: 'Crimson', cyan: '#f43f5e', violet: '#fb7185' },
    matrix: { name: 'Matrix Green', cyan: '#22c55e', violet: '#10b981' },
    lofi: { name: 'Lofi Amber', cyan: '#f59e0b', violet: '#d97706' },
  };
  const applyTheme = (key) => {
    const t = THEMES[key] || THEMES.cyan;
    localStorage.setItem('scempyy_theme', key in THEMES ? key : 'cyan');
    document.documentElement.style.setProperty('--cyan', t.cyan);
    document.documentElement.style.setProperty('--accent', t.cyan);
    document.documentElement.style.setProperty('--violet', t.violet);
  };
  applyTheme(localStorage.getItem('scempyy_theme') || 'cyan');
  window.setScempyyTheme = applyTheme;

  // #4 Persistent Mini-Player Bar (shown on non-/music/ pages when a track was recently played)
  if (!location.pathname.startsWith('/music')) {
    try {
      const np = JSON.parse(localStorage.getItem('scempyy_now_playing') || 'null');
      if (np && np.title && (Date.now() - (np.ts || 0)) < 7200000) {
        const bar = document.createElement('a');
        bar.href = '/music/';
        Object.assign(bar.style, {
          position: 'fixed', bottom: '46px', right: '12px', zIndex: '9997',
          display: 'flex', alignItems: 'center', gap: '10px', padding: '7px 14px',
          borderRadius: '999px', background: 'rgba(8,14,28,0.88)',
          border: '1px solid rgba(0,245,212,0.35)', backdropFilter: 'blur(12px)',
          color: '#e2e8f0', textDecoration: 'none', fontSize: '12px',
          fontFamily: "'Rajdhani', system-ui, sans-serif", maxWidth: '280px',
          boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
        });
        bar.innerHTML = `<span style="color:var(--cyan);">♫</span><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;"><b>${np.title}</b> · ${np.artist || ''}</span>`;
        document.body.appendChild(bar);
      }
    } catch (_) {}
  }

  // #3 Ctrl+K Global Command Palette
  const overlay = document.createElement('div');
  Object.assign(overlay.style, {
    position: 'fixed', inset: '0', zIndex: '10000', background: 'rgba(3,5,12,0.78)',
    backdropFilter: 'blur(10px)', display: 'none', placeItems: 'center', padding: '16px',
  });
  overlay.innerHTML = `
    <div style="width:100%;max-width:460px;background:#0a1120;border:1px solid rgba(0,245,212,0.4);border-radius:16px;padding:14px;font-family:'Rajdhani',sans-serif;color:#e2e8f0;box-shadow:0 24px 60px rgba(0,0,0,0.75);">
      <input id="cmdk-in" type="text" placeholder="Jump to page or switch theme (Ctrl+K)..." style="width:100%;padding:10px 12px;border-radius:10px;border:1px solid rgba(255,255,255,0.14);background:#050811;color:#fff;font-size:15px;outline:none;" />
      <div id="cmdk-list" style="margin-top:10px;max-height:260px;overflow-y:auto;display:flex;flex-direction:column;gap:6px;"></div>
    </div>
  `;
  document.body.appendChild(overlay);

  const items = [
    { label: '⚡ Main VFX Hub', run: () => (location.href = '/') },
    { label: '👤 About Owner / Portfolio', run: () => (location.href = '/about/') },
    { label: '🎧 Music Studio', run: () => (location.href = '/music/') },
    { label: '🎉 Party Aux DJ (Hook-Drop)', run: () => (location.href = '/music/party/') },
    { label: '🌐 In-Site Web Browser', run: () => (location.href = '/browser/') },
    { label: '🛡️ Admin Hub', run: () => (location.href = '/admin/') },
    { label: '🖥️ Server Control', run: () => (location.href = '/admin/server/') },
    { label: '📻 Radio Deck', run: () => (location.href = '/admin/radio/') },
    { label: '🎨 Theme: Cyber Cyan', run: () => applyTheme('cyan') },
    { label: '🎨 Theme: Crimson', run: () => applyTheme('crimson') },
    { label: '🎨 Theme: Matrix Green', run: () => applyTheme('matrix') },
    { label: '🎨 Theme: Lofi Amber', run: () => applyTheme('lofi') },
  ];

  const cmdIn = overlay.querySelector('#cmdk-in');
  const cmdList = overlay.querySelector('#cmdk-list');
  const renderCmds = (q = '') => {
    cmdList.innerHTML = '';
    items.filter((i) => i.label.toLowerCase().includes(q.toLowerCase())).forEach((it) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = it.label;
      Object.assign(b.style, {
        textAlign: 'left', padding: '8px 12px', borderRadius: '8px',
        border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)',
        color: '#e2e8f0', cursor: 'pointer', fontFamily: 'inherit', fontSize: '14px', fontWeight: '600',
      });
      b.onclick = () => { overlay.style.display = 'none'; it.run(); };
      cmdList.appendChild(b);
    });
  };
  cmdIn.addEventListener('input', () => renderCmds(cmdIn.value));
  overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.style.display = 'none'; });
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      const open = overlay.style.display === 'grid';
      overlay.style.display = open ? 'none' : 'grid';
      if (!open) { renderCmds(''); cmdIn.value = ''; cmdIn.focus(); }
    } else if (e.key === 'Escape' && overlay.style.display === 'grid') {
      overlay.style.display = 'none';
    }
  });
})();
