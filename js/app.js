/**
 * VeloFeed — app.js
 * SPA router, theme toggle, sidebar, toast system, global init.
 */
import { Store } from './api.js';
import { initDonor }     from './donor.js';
import { initRecipient } from './recipient.js';
import { initLogistics } from './logistics.js';
import { initImpact }    from './impact.js';
import { initInfo }      from './info.js';

// ─── Theme ─────────────────────────────────────────────────────────
const THEME_KEY = 'vf-theme';

function getTheme() {
  return localStorage.getItem(THEME_KEY) || 'dark';
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const btn = document.getElementById('theme-toggle');
  if (!btn) return;
  const sunIcon  = btn.querySelector('.icon-sun');
  const moonIcon = btn.querySelector('.icon-moon');
  if (sunIcon)  sunIcon.style.display  = theme === 'dark'  ? 'block' : 'none';
  if (moonIcon) moonIcon.style.display = theme === 'light' ? 'block' : 'none';
}

function toggleTheme() {
  const current = getTheme();
  const next = current === 'dark' ? 'light' : 'dark';
  localStorage.setItem(THEME_KEY, next);
  applyTheme(next);
}

// ─── Router ────────────────────────────────────────────────────────
const pages = ['donor', 'recipient', 'logistics', 'impact', 'info'];
const pageInits = { donor: initDonor, recipient: initRecipient, logistics: initLogistics, impact: initImpact, info: initInfo };
const initialised = new Set();

function navigateTo(pageId) {
  if (!pages.includes(pageId)) pageId = 'recipient';

  // Panels
  document.querySelectorAll('.page-panel').forEach(p => p.classList.remove('active'));
  const panel = document.getElementById(`page-${pageId}`);
  if (panel) {
    panel.classList.add('active');
    panel.classList.remove('page-enter');
    void panel.offsetWidth; // reflow
    panel.classList.add('page-enter');
  }

  // Nav items
  document.querySelectorAll('.nav-item').forEach(n => {
    n.classList.toggle('active', n.dataset.page === pageId);
  });

  // Update hash
  history.replaceState(null, '', `#${pageId}`);

  // Lazy-init page module once
  if (!initialised.has(pageId) && pageInits[pageId]) {
    pageInits[pageId]();
    initialised.add(pageId);
  } else if (pageId === 'impact' && initialised.has('impact')) {
    // Re-render charts on re-visit (canvas context can be stale)
    window.__vf_impact_refresh?.();
  } else if (pageId === 'recipient' && initialised.has('recipient')) {
    window.__vf_recipient_refresh?.();
  }

  // Mobile: close sidebar
  closeSidebar();

  // Update document title
  const titles = {
    donor: 'Donor Portal',
    recipient: 'Recipient Dashboard',
    logistics: 'Logistics Module',
    impact: 'Impact Dashboard',
    info: 'About VeloFeed',
  };
  document.title = `VeloFeed — ${titles[pageId] || pageId}`;
}

// ─── Sidebar ────────────────────────────────────────────────────────
function openSidebar() {
  document.getElementById('sidebar').classList.add('open');
  document.getElementById('sidebar-backdrop').classList.add('open');
  document.querySelector('.hamburger')?.classList.add('open');
}
function closeSidebar() {
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebar-backdrop').classList.remove('open');
  document.querySelector('.hamburger')?.classList.remove('open');
}

// ─── Toast system ──────────────────────────────────────────────────
function toast(message, type = 'info', durationMs = 4000) {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const icons = {
    success: `<svg width="18" height="18" fill="none" stroke="#fb923c" stroke-width="2" viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>`,
    warning: `<svg width="18" height="18" fill="none" stroke="#f59e0b" stroke-width="2" viewBox="0 0 24 24"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
    error:   `<svg width="18" height="18" fill="none" stroke="#ef4444" stroke-width="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>`,
    info:    `<svg width="18" height="18" fill="none" stroke="#3b82f6" stroke-width="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`,
  };

  const t = document.createElement('div');
  t.className = `toast ${type} toast-enter`;
  t.innerHTML = `
    <span class="toast-icon">${icons[type] || icons.info}</span>
    <span class="toast-msg">${message}</span>
  `;
  container.appendChild(t);

  setTimeout(() => {
    t.classList.remove('toast-enter');
    t.classList.add('toast-leave');
    t.addEventListener('animationend', () => t.remove());
  }, durationMs);
}

// ─── Live stats in topbar ──────────────────────────────────────────
function updateTopbarStats() {
  const s = Store.getState();
  const available = s.donations.filter(d => d.status === 'available').length;
  const el = document.getElementById('topbar-live');
  if (el) el.textContent = `${available} active listings`;

  Store.on('donationsChanged', () => {
    const avail = Store.getState().donations.filter(d => d.status === 'available').length;
    if (el) el.textContent = `${avail} active listings`;
  });
}

// ─── Init ───────────────────────────────────────────────────────────
function init() {
  // Apply saved theme
  applyTheme(getTheme());

  // Theme toggle
  document.getElementById('theme-toggle')?.addEventListener('click', toggleTheme);

  // Nav items
  document.querySelectorAll('.nav-item[data-page]').forEach(item => {
    item.addEventListener('click', () => navigateTo(item.dataset.page));
  });

  // Hamburger
  document.querySelector('.hamburger')?.addEventListener('click', () => {
    const sidebar = document.getElementById('sidebar');
    if (sidebar.classList.contains('open')) closeSidebar();
    else openSidebar();
  });

  // Backdrop
  document.getElementById('sidebar-backdrop')?.addEventListener('click', closeSidebar);

  // Hash routing
  const hash = location.hash.replace('#', '') || 'recipient';
  navigateTo(hash);

  // Topbar live stats
  updateTopbarStats();

  // Clock in topbar
  const clockEl = document.getElementById('topbar-clock');
  if (clockEl) {
    const tick = () => {
      clockEl.textContent = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
    };
    tick();
    setInterval(tick, 30000);
  }
}

// Expose globally for HTML script tag
window.VeloFeed = { toast, navigateTo };
document.addEventListener('DOMContentLoaded', init);

export { toast, navigateTo };
