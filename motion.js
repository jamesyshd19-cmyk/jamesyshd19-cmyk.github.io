/* Native, finite motion. The unenhanced HTML/CSS is the visible fallback. */
(() => {
  'use strict';
  const root = document.documentElement;
  const hero = document.querySelector('[data-motion-stage]');
  const map = document.querySelector('[data-motion-map]');
  const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  root.dataset.motion = 'off';
  if (!hero || !media || typeof hero.animate !== 'function' ||
      typeof window.IntersectionObserver !== 'function') return;

  const names = [...document.querySelectorAll('[data-name-line]')];
  const photo = document.querySelector('.portrait-photo');
  const routes = [...document.querySelectorAll('[data-project-route]')];
  const nodes = [...document.querySelectorAll('[data-map-node]')];
  const reveals = [...document.querySelectorAll('[data-motion-reveal]')];
  const projects = [...document.querySelectorAll('[data-project]')];
  const rows = [...document.querySelectorAll('[data-motion-row]')];
  const textParts = new Map();
  for (const row of rows) {
    const blocks = [...row.querySelectorAll('[data-row-part]')]
      .flatMap(part => part.tagName === 'DL' ? [...part.children] : [part]);
    blocks.forEach((part, index) => textParts.set(part, { row, index }));
  }
  const owned = new Map();
  const seen = new WeakSet();
  const visibleRows = new WeakSet();
  const visibleParts = new WeakSet();
  const ease = 'cubic-bezier(0.16, 1, 0.3, 1)';
  const routeEase = 'cubic-bezier(0.45, 0, 0.55, 1)';
  let observer = null;
  let pageHidden = false;
  let introduced = false;
  let mapIntroduced = false;
  let synchronized = false;
  let wasRunning = false;
  let lineFrame = null;

  const enabled = () => !media.matches && !document.hidden && !pageHidden;
  function play(element, frames, options = {}, owner = element) {
    if (!element || !enabled()) return;
    const animation = element.animate(frames, { duration: 380, easing: ease, fill: 'backwards', ...options });
    owned.set(animation, { owner, element });
    const settle = () => {
      owned.delete(animation);
      if (textParts.has(element) && !inViewport(element)) visibleParts.delete(element);
    };
    animation.finished.then(settle, settle);
  }
  function cancel(owner) {
    for (const [animation, target] of owned) {
      if (!owner || target.owner === owner || target.element === owner) {
        animation.cancel();
        owned.delete(animation);
      }
    }
  }
  function introduce() {
    if (introduced || !enabled()) return;
    introduced = true;
    names.forEach((line, index) => play(line,
      [{ transform: 'translateY(8px)', opacity: 0.65 }, { transform: 'none', opacity: 1 }],
      { duration: 480, delay: index * 70 }, hero));
  }
  function introduceMap() {
    if (!map || mapIntroduced || !enabled()) return;
    mapIntroduced = true;
    // The portrait settles before the hairlines introduce the project index.
    play(photo, [{ opacity: 0.75 }, { opacity: 1 }], { duration: 480 }, map);
    routes.forEach((route, index) => {
      const delay = 80 + index * 60;
      play(route, [{ transform: 'scaleX(0)' }, { transform: 'none' }],
        { duration: 300, delay, easing: routeEase }, map);
    });
  }
  function selectProject(id) {
    if (!nodes.some(node => node.dataset.mapNode === id)) return;
    for (const route of routes) route.dataset.active = String(route.dataset.projectRoute === id);
  }
  function updateRowLines() {
    if (!enabled()) return;
    const height = window.innerHeight || 1;
    const clamp = value => Math.max(0, Math.min(1, value));
    for (const row of rows) {
      const bottom = row.getBoundingClientRect().bottom;
      const entering = clamp((height * 0.95 - bottom) / (height * 0.22));
      const leaving = clamp(bottom / (height * 0.18));
      row.style.setProperty('--line-progress', Math.min(entering, leaving).toFixed(3));
    }
  }
  function queueRowLines() {
    if (!enabled() || lineFrame !== null) return;
    lineFrame = window.requestAnimationFrame(() => {
      lineFrame = null;
      updateRowLines();
    });
  }
  function introduceRow(row) {
    const icon = row.querySelector('[data-row-icon]');
    const start = {
      'future-founders': 'translateX(-8px)',
      'north-star': 'rotate(-10deg) scale(.94)',
      'focusbank': 'rotate(-14deg)',
      'dashboard': 'translateY(8px)',
      'oncue': 'scale(.9)'
    }[row.dataset.motionRow] || 'scale(.94)';
    play(icon, [{ transform: start, opacity: 0.7 }, { transform: 'none', opacity: 1 }],
      { duration: 460 }, row);
  }
  function slideText(element, owner, delay = 0) {
    play(element, [{ transform: 'translateY(22px)', opacity: 0.16 },
      { transform: 'none', opacity: 1 }], { duration: 470, delay }, owner);
  }
  function linkedTarget() {
    const hash = window.location?.hash;
    return hash?.length > 1 ? document.getElementById(hash.slice(1)) : null;
  }
  function targetsLink(element, target = linkedTarget()) {
    return !!target && (element === target || element.closest?.('article,section') === target);
  }
  function onIntersection(entries) {
    if (!enabled()) return; // A callback may already be queued when motion is disabled.
    for (const entry of entries) {
      if (entry.target === hero) {
        if (entry.isIntersecting) introduce();
        else cancel(hero);
        continue;
      }
      if (entry.target === map) {
        if (entry.isIntersecting) introduceMap();
        else cancel(map);
        continue;
      }
      const part = textParts.get(entry.target);
      if (part) {
        if (!entry.isIntersecting) {
          // The slide itself can briefly move a block beyond the viewport edge.
          const moving = [...owned.values()].some(animation => animation.element === entry.target);
          if (!moving) visibleParts.delete(entry.target);
        } else if (entry.intersectionRatio >= 0.12 && !visibleParts.has(entry.target)) {
          visibleParts.add(entry.target);
          if (!part.row.contains(document.activeElement) && !targetsLink(entry.target)) {
            slideText(entry.target, part.row, Math.min(part.index, 3) * 38);
          }
        }
        continue;
      }
      if (rows.includes(entry.target)) {
        if (!entry.isIntersecting) {
          visibleRows.delete(entry.target);
          cancel(entry.target);
        } else if (entry.intersectionRatio >= 0.12 && !visibleRows.has(entry.target)) {
          visibleRows.add(entry.target);
          if (entry.target.dataset.project) selectProject(entry.target.dataset.project);
          if (!entry.target.contains(document.activeElement) && !targetsLink(entry.target)) introduceRow(entry.target);
        }
        continue;
      }
      if (!entry.isIntersecting) { cancel(entry.target); continue; }
      if (entry.target.dataset.project) selectProject(entry.target.dataset.project);
      if (!reveals.includes(entry.target) || seen.has(entry.target)) continue;
      seen.add(entry.target);
      if (!targetsLink(entry.target)) slideText(entry.target, entry.target);
    }
  }
  function inViewport(element) {
    const bounds = element.getBoundingClientRect();
    return bounds.bottom > 0 && bounds.top < window.innerHeight;
  }
  function markVisible(elements, set) {
    for (const element of elements) if (inViewport(element)) set.add(element);
  }
  function sync() {
    const running = enabled();
    if (running && !wasRunning && synchronized) {
      markVisible(rows, visibleRows);
      markVisible(textParts.keys(), visibleParts);
      markVisible(reveals, seen);
    }
    synchronized = true;
    wasRunning = running;
    root.dataset.motion = running ? 'on' : 'off';
    if (!running) {
      if (lineFrame !== null) window.cancelAnimationFrame(lineFrame);
      lineFrame = null;
      observer?.disconnect();
      observer = null;
      cancel();
      return;
    }
    updateRowLines();
    if (!observer) {
      const current = new IntersectionObserver(entries => {
        if (observer === current) onIntersection(entries);
      }, { threshold: 0.12 });
      observer = current;
      for (const target of new Set([hero, map, ...reveals, ...projects, ...rows, ...textParts.keys()].filter(Boolean))) observer.observe(target);
    }
    const bounds = hero.getBoundingClientRect();
    if (bounds.bottom > 0 && bounds.top < window.innerHeight) introduce();
    const mapBounds = map?.getBoundingClientRect();
    if (mapBounds && mapBounds.bottom > 0 && mapBounds.top < window.innerHeight) introduceMap();
  }

  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pagehide', () => { pageHidden = true; sync(); });
  window.addEventListener('pageshow', () => { pageHidden = false; sync(); });
  window.addEventListener('scroll', queueRowLines, { passive: true });
  window.addEventListener('resize', queueRowLines);
  window.addEventListener('hashchange', () => {
    const target = linkedTarget();
    if (!target) return;
    cancel(target);
    for (const element of [...reveals, ...textParts.keys()]) {
      if (targetsLink(element, target)) cancel(element);
    }
  });
  document.fonts?.ready.then(queueRowLines);
  if (media.addEventListener) media.addEventListener('change', sync);
  else media.addListener?.(sync);
  for (const node of nodes) {
    node.addEventListener('pointerenter', () => selectProject(node.dataset.mapNode));
    node.addEventListener('focus', () => {
      selectProject(node.dataset.mapNode);
      mapIntroduced = true;
      cancel(map); // A focused map link is immediately at rest, like a focused row.
    });
  }
  for (const row of rows) row.addEventListener('focusin', () => {
    visibleRows.add(row);
    cancel(row); // Keep the focused link and surrounding copy still while tabbing.
  });
  sync();
})();
