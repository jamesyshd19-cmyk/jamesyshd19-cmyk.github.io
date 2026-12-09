(() => {
  'use strict';
  const root = document.documentElement;
  const system = window.matchMedia?.('(prefers-color-scheme: dark)');
  const key = 'james-yoshida-theme';
  let preference = null;
  let button = null;
  let transitionTimer;
  try {
    const saved = window.localStorage.getItem(key);
    if (saved === 'light' || saved === 'dark') preference = saved;
  } catch { /* Storage can be unavailable in a private or embedded browser. */ }

  function apply(theme) {
    root.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    // The page declares its own browser colors; these defaults cover a page that does not.
    meta?.setAttribute('content', meta.dataset?.[theme] || (theme === 'light' ? '#f2f6f8' : '#0d1721'));
    if (!button) return;
    const next = theme === 'dark' ? 'light' : 'dark';
    button.querySelector('[data-theme-name]').textContent = next === 'light' ? 'Light mode' : 'Dark mode';
    button.setAttribute('aria-label', `Switch to ${next} mode`);
  }
  function stopTransition() {
    window.clearTimeout?.(transitionTimer);
    delete root.dataset.themeTransition;
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopTransition();
  });
  function followSystem() {
    if (!preference) apply(system ? (system.matches ? 'dark' : 'light') : 'dark');
  }
  apply(preference || (system ? (system.matches ? 'dark' : 'light') : 'dark'));
  function bind() {
    button = document.querySelector('[data-theme-toggle]');
    if (!button) return;
    button.hidden = false;
    apply(root.dataset.theme);
    button.addEventListener('click', () => {
      preference = root.dataset.theme === 'dark' ? 'light' : 'dark';
      if (!document.hidden && window.setTimeout && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        window.clearTimeout(transitionTimer);
        root.dataset.themeTransition = 'on';
        transitionTimer = window.setTimeout(stopTransition, 380);
      }
      apply(preference);
      try { window.localStorage.setItem(key, preference); } catch { /* Keep the choice for this page. */ }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind, { once: true });
  else bind();
  if (system?.addEventListener) system.addEventListener('change', followSystem);
  else system?.addListener?.(followSystem);
})();
