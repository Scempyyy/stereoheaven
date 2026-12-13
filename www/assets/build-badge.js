(() => {
  if (!document.querySelector('script[src="/assets/site-hud.js"]')) {
    const hs = document.createElement('script');
    hs.src = '/assets/site-hud.js';
    hs.defer = true;
    document.body.appendChild(hs);
  }

  const isRootScempyy = () => {
    try {
      return Boolean(
        localStorage.getItem('scempyy_user_tok') &&
        localStorage.getItem('scempyy_user_name') === 'rootscempyy'
      );
    } catch (_) {
      return false;
    }
  };

  let timerId = null;
  const syncBadge = () => {
    const existing = document.getElementById('scempyy-build-badge');
    if (!isRootScempyy()) {
      if (existing) existing.remove();
      if (timerId) { clearInterval(timerId); timerId = null; }
      return;
    }
    if (existing) return;

    const badge = document.createElement('div');
    badge.id = 'scempyy-build-badge';
    Object.assign(badge.style, {
      position: 'fixed',
      bottom: '12px',
      right: '12px',
      zIndex: '9999',
      padding: '6px 12px',
      borderRadius: '999px',
      background: 'rgba(6, 11, 22, 0.78)',
      border: '1px solid rgba(0, 245, 212, 0.28)',
      backdropFilter: 'blur(12px)',
      color: '#94a3b8',
      fontFamily: "'JetBrains Mono', 'Rajdhani', monospace",
      fontSize: '11px',
      letterSpacing: '0.08em',
      pointerEvents: 'none',
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      boxShadow: '0 6px 20px rgba(0, 0, 0, 0.45)',
    });

    const dot = document.createElement('span');
    Object.assign(dot.style, {
      width: '7px',
      height: '7px',
      borderRadius: '50%',
      background: '#00f5d4',
      boxShadow: '0 0 8px #00f5d4',
      flexShrink: '0',
    });

    const label = document.createElement('span');
    label.textContent = 'SYNCING BUILD...';
    badge.append(dot, label);
    document.body.appendChild(badge);

    let commit = '...';
    let publishedMs = 0;

    const fmtAgo = (sec) => {
      if (sec < 60) return `${sec}s ago`;
      const m = Math.floor(sec / 60);
      const s = sec % 60;
      if (m < 60) return `${m}m ${s}s ago`;
      const h = Math.floor(m / 60);
      if (h < 24) return `${h}h ${m % 60}m ago`;
      return `${Math.floor(h / 24)}d ${h % 24}h ago`;
    };

    const render = () => {
      if (!publishedMs) return;
      const sec = Math.max(0, Math.floor((Date.now() - publishedMs) / 1000));
      if (sec < 60) {
        dot.style.background = '#f59e0b';
        dot.style.boxShadow = '0 0 8px #f59e0b';
        label.innerHTML = `<b style="color:#fcd34d">${commit}</b> · DEPLOYING (~${60 - sec}s) · ${fmtAgo(sec)}`;
      } else {
        dot.style.background = '#00f5d4';
        dot.style.boxShadow = '0 0 8px #00f5d4';
        label.innerHTML = `<b style="color:#e2e8f0">${commit}</b> · ${fmtAgo(sec)}`;
      }
    };

    fetch(`/assets/version.json?t=${Date.now()}`, { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        commit = d.commit || 'main';
        publishedMs = Date.parse(d.publishedAt) || Date.now();
        render();
        timerId = setInterval(render, 1000);
      })
      .catch(() => {
        label.textContent = 'BUILD: OFFLINE';
      });
  };

  window.__syncBuildBadge = syncBadge;
  window.addEventListener('storage', syncBadge);
  syncBadge();
})();
