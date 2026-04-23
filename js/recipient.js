/**
 * VeloFeed — recipient.js
 * Recipient dashboard: proximity-sorted donation feed,
 * real-time polling, animated status badges, claim action.
 */
import { API, Store } from './api.js';
import { toast } from './app.js';
import { escHtml, timeRemainingLabel } from './donor.js';

let pollInterval = null;

export function initRecipient() {
  renderRecipientDashboard();
  window.__vf_recipient_refresh = refreshFeed;
}

function renderRecipientDashboard() {
  const panel = document.getElementById('page-recipient');
  if (!panel) return;

  panel.innerHTML = `
    <div class="flex justify-between items-center mb-6 anim-fade-in" style="flex-wrap:wrap;gap:var(--sp-4)">
      <div>
        <p class="section-eyebrow">Recipient Dashboard</p>
        <h2 class="section-title" style="margin:0">Available Donations</h2>
      </div>
      <div class="flex gap-3 items-center flex-wrap">
        <div class="flex items-center gap-2" style="background:var(--bg-card);border:1px solid var(--border-subtle);border-radius:var(--radius);padding:var(--sp-2) var(--sp-3)">
          <svg width="14" height="14" fill="none" stroke="var(--accent)" stroke-width="2" viewBox="0 0 24 24">
            <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>
          </svg>
          <span class="text-xs text-muted">Radius:</span>
          <select id="radius-select" class="form-control text-xs" style="padding:2px 6px;height:auto;min-width:80px;border:none;background:transparent;outline:none">
            <option value="5">5 km</option>
            <option value="10">10 km</option>
            <option value="25" selected>25 km</option>
            <option value="50">50 km</option>
          </select>
        </div>
        <select id="category-filter" class="form-control text-xs" style="padding:var(--sp-2) var(--sp-3);height:auto">
          <option value="">All Categories</option>
          <option value="Cooked Meals">Cooked Meals</option>
          <option value="Produce">Produce</option>
          <option value="Bakery">Bakery</option>
          <option value="Dairy">Dairy</option>
          <option value="Non-perishable">Non-perishable</option>
        </select>
        <select id="status-filter" class="form-control text-xs" style="padding:var(--sp-2) var(--sp-3);height:auto">
          <option value="" selected>All Statuses</option>
          <option value="available">Available</option>
          <option value="reserved">Reserved</option>
          <option value="collected">Collected</option>
        </select>
        <button class="btn btn-ghost btn-sm" id="btn-refresh">
          <svg id="refresh-icon" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path d="M23 4v6h-6"/><path d="M1 20v-6h6"/><path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/>
          </svg>
          Refresh
        </button>
      </div>
    </div>

    <!-- Urgency banner -->
    <div id="urgency-banner" class="anim-fade-in" style="display:none;background:rgba(239,68,68,0.1);border:1px solid rgba(239,68,68,0.3);border-radius:var(--radius);padding:var(--sp-3) var(--sp-5);margin-bottom:var(--sp-5);display:flex;align-items:center;gap:var(--sp-3)">
      <svg width="18" height="18" fill="none" stroke="#ef4444" stroke-width="2" viewBox="0 0 24 24">
        <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
      </svg>
      <span class="text-sm" style="color:#ef4444;font-weight:600" id="urgency-text">Urgent items available — claim now before they expire</span>
    </div>

    <!-- Live indicator -->
    <div class="flex items-center gap-3 mb-5 anim-fade-in anim-delay-1">
      <div class="flex items-center gap-2">
        <span class="status-dot available"></span>
        <span class="text-xs text-muted">Live feed</span>
      </div>
      <span class="text-muted" style="font-size:var(--text-xs)">—</span>
      <span class="text-xs text-muted" id="last-updated">Updating...</span>
      <div class="dot-loader" id="poll-loader" style="display:none">
        <span></span><span></span><span></span>
      </div>
    </div>

    <!-- Donation grid -->
    <div id="donation-grid" class="grid-auto">
      ${renderSkeletons(6)}
    </div>

    <!-- Detail modal -->
    <div class="modal-overlay" id="donation-modal">
      <div class="modal" role="dialog" aria-modal="true">
        <div class="modal-header">
          <h3 class="modal-title" id="modal-title">Donation Details</h3>
          <button class="btn-icon" id="modal-close" aria-label="Close">
            <svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
        </div>
        <div class="modal-body" id="modal-body"></div>
        <div class="modal-footer" id="modal-footer"></div>
      </div>
    </div>
  `;

  // Bind events
  document.getElementById('btn-refresh')?.addEventListener('click', manualRefresh);
  document.getElementById('radius-select')?.addEventListener('change', refreshFeed);
  document.getElementById('category-filter')?.addEventListener('change', refreshFeed);
  document.getElementById('status-filter')?.addEventListener('change', refreshFeed);
  document.getElementById('modal-close')?.addEventListener('click', closeModal);
  document.getElementById('donation-modal')?.addEventListener('click', e => {
    if (e.target.id === 'donation-modal') closeModal();
  });

  Store.on('donationsChanged', refreshFeed);

  // Initial load
  refreshFeed();

  // Poll every 15s
  if (pollInterval) clearInterval(pollInterval);
  pollInterval = setInterval(refreshFeed, 15000);
}

async function refreshFeed() {
  const grid = document.getElementById('donation-grid');
  if (!grid) return;

  const loaderEl = document.getElementById('poll-loader');
  if (loaderEl) loaderEl.style.display = 'flex';

  const radius   = parseFloat(document.getElementById('radius-select')?.value   ?? 25);
  const catFilter= document.getElementById('category-filter')?.value  ?? '';
  const statFilter=document.getElementById('status-filter')?.value    ?? '';

  try {
    const s = Store.getState();
    let donations = await API.getDonations(s.currentUser.lat, s.currentUser.lon, radius);

    if (catFilter)  donations = donations.filter(d => d.category === catFilter);
    if (statFilter) donations = donations.filter(d => d.status   === statFilter);

    // Urgency banner
    const urgents = donations.filter(d => d.urgent && d.status === 'available');
    const banner  = document.getElementById('urgency-banner');
    if (banner) banner.style.display = urgents.length ? 'flex' : 'none';

    // Render
    if (donations.length === 0) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column:1/-1">
          <svg width="56" height="56" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24">
            <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/><line x1="8" y1="11" x2="14" y2="11"/>
          </svg>
          <h4>No listings found</h4>
          <p class="text-sm" style="margin-top:4px">Try expanding the radius or clearing filters.</p>
        </div>`;
    } else {
      grid.innerHTML = donations.map((d, i) => renderDonationCard(d, i)).join('');

      // Bind card clicks
      grid.querySelectorAll('.donation-card[data-id]').forEach(card => {
        card.addEventListener('click', () => {
          const don = donations.find(d => d.id === card.dataset.id);
          if (don) openModal(don);
        });
      });
    }

    // Update timestamp
    const lu = document.getElementById('last-updated');
    if (lu) lu.textContent = `Updated ${new Date().toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit',second:'2-digit'})}`;

  } finally {
    if (loaderEl) loaderEl.style.display = 'none';
    const icon = document.getElementById('refresh-icon');
    if (icon) icon.style.animation = '';
  }
}

function manualRefresh() {
  const icon = document.getElementById('refresh-icon');
  if (icon) icon.style.animation = 'spin 600ms linear infinite';
  refreshFeed().then(() => {
    if (icon) icon.style.animation = '';
  });
}

export function getCategoryImage(title, category) {
  const t = (title || category || '').toLowerCase();
  
  if (t.includes('pizza')) return 'https://images.unsplash.com/photo-1604382354936-07c5d9983bd3?auto=format&fit=crop&w=600&q=80';
  if (t.includes('burger')) return 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80';
  if (t.includes('salad')) return 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=600&q=80';
  if (t.includes('bread')) return 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=600&q=80';
  if (t.includes('apple') || t.includes('fruit')) return 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=600&q=80';
  if (t.includes('rice') || t.includes('meal')) return 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80';
  
  // Specific Indian / local food
  if (t.includes('chole') || t.includes('bhature') || t.includes('curry') || t.includes('paneer') || t.includes('dal') || t.includes('biryani')) {
    return 'https://images.unsplash.com/photo-1585937421606-fa9aae0fe8ce?auto=format&fit=crop&w=600&q=80';
  }

  // Juices and beverages
  if (t.includes('juice') || t.includes('beverage') || t.includes('drink')) {
    return 'https://images.unsplash.com/photo-1600271886742-f049cd451bba?auto=format&fit=crop&w=600&q=80';
  }

  const images = {
    'Cooked Meals': 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80',
    'Produce': 'https://images.unsplash.com/photo-1488459716781-31db52582fe9?auto=format&fit=crop&w=600&q=80',
    'Bakery': 'https://images.unsplash.com/photo-1483695028939-5bb13f8648b0?auto=format&fit=crop&w=600&q=80',
    'Dairy': 'https://images.unsplash.com/photo-1628088062854-d1870b4553da?auto=format&fit=crop&w=600&q=80',
    'Non-perishable': 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=600&q=80'
  };
  return images[category] || 'https://images.unsplash.com/photo-1490818387583-1b0ba68dd16f?auto=format&fit=crop&w=600&q=80';
}

function renderSkeletons(n) {
  return Array.from({ length: n }, () => `
    <div class="donation-card" style="padding:0">
      <div class="skeleton" style="height:180px;width:100%;border-radius:0"></div>
      <div class="donation-card__body">
        <div class="skeleton" style="height:18px;width:70%;margin-bottom:6px"></div>
        <div class="skeleton" style="height:12px;width:40%;margin-bottom:12px"></div>
        <div class="skeleton" style="height:1px;width:100%;margin-bottom:12px"></div>
        <div class="skeleton" style="height:18px;width:55%"></div>
      </div>
    </div>
  `).join('');
}

function renderDonationCard(d, index) {
  const statusClass = { available: 'badge-available', reserved: 'badge-reserved', collected: 'badge-collected' }[d.status] ?? 'badge-neutral';
  const dotClass    = { available: 'available', reserved: 'reserved', collected: 'collected' }[d.status] ?? '';
  const statusLabel = d.status.charAt(0).toUpperCase() + d.status.slice(1);
  const timeLeft    = timeRemainingLabel(new Date(d.freshness));
  const isUrgent    = d.urgent || (new Date(d.freshness) - Date.now()) < 2 * 3600000;
  const rating      = (d.donorRating || 4.5).toFixed(1);

  return `
    <div class="donation-card anim-fade-in anim-delay-${Math.min(index + 1, 5)}" data-id="${d.id}" tabindex="0" role="button" aria-label="View ${escHtml(d.title)} details">
      ${isUrgent && d.status === 'available' ? '<div class="donation-card__urgent-badge">Urgent</div>' : ''}
      <div class="donation-card__img-wrap">
        <img class="donation-card__img" src="${d.photo || getCategoryImage(d.title, d.category)}" alt="${escHtml(d.title)}" loading="lazy" onerror="this.onerror=null; this.src='data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjOWNhM2FmIiBzdHJva2Utd2lkdGg9IjIiPjxwYXRoIGQ9Ik0yIDEzaDIwTTQgMTNjMCA0LjQxOCAzLjU4MiA4IDggOHM4LTMuNTgyIDgtOE0xMiAydjEwTTggNXY1TTE2IDV2NSIvPjwvc3ZnPg=='; this.style.padding='2rem';" style="background:#e5e7eb; object-fit: cover; object-position: center;">
        <div class="donation-card__img-overlay">
          <span style="font-size:0.85rem;font-weight:700">${timeLeft} left</span>
          <span style="font-size:0.75rem;opacity:0.9">${d.distanceKm} km away</span>
        </div>
      </div>
      
      <div class="donation-card__body">
        <div class="donation-card__title-row">
          <div>
            <div class="donation-card__title">${escHtml(d.title)}</div>
            <div class="donation-card__donor">${escHtml(d.donor)}</div>
          </div>
        </div>

        <div class="donation-card__meta">
          <span>${escHtml(d.category)} • ${d.quantity} kg</span>
        </div>

        <div class="donation-card__bottom">
          <span class="badge ${statusClass}">
            <span class="status-dot ${dotClass}"></span>
            ${statusLabel}
          </span>
          <div style="width: 70px; height: 5px; background: var(--bg-root); border-radius: 4px; overflow: hidden;" title="Freshness: ${freshnessPercent(d.freshness)}%">
            <div style="height:100%; background: var(--accent); width: ${freshnessPercent(d.freshness)}%"></div>
          </div>
        </div>
      </div>
    </div>
  `;
}

function freshnessPercent(freshness) {
  const total = 8 * 3600000; // assume 8h window for display
  const left  = Math.max(0, new Date(freshness) - Date.now());
  return Math.min(100, Math.round((left / total) * 100));
}

// ─── Modal ──────────────────────────────────────────────────────────
function openModal(d) {
  const overlay = document.getElementById('donation-modal');
  const title   = document.getElementById('modal-title');
  const body    = document.getElementById('modal-body');
  const footer  = document.getElementById('modal-footer');
  if (!overlay) return;

  const timeLeft = timeRemainingLabel(new Date(d.freshness));
  const isAvail  = d.status === 'available';
  const statusClass = { available: 'badge-available', reserved: 'badge-reserved', collected: 'badge-collected' }[d.status] ?? 'badge-neutral';

  title.textContent = d.title;

  body.innerHTML = `
    <div class="flex flex-col gap-5">
      <div class="flex justify-between items-center flex-wrap gap-3">
        <div>
          <p class="text-sm font-semi" style="color:var(--text-primary)">${escHtml(d.donor)}</p>
        </div>
        <span class="badge ${statusClass}" style="font-size:var(--text-xs)">
          <span class="status-dot ${d.status}"></span>
          ${d.status.charAt(0).toUpperCase() + d.status.slice(1)}
        </span>
      </div>

      <table class="data-table">
        <tr><td style="color:var(--text-muted);width:40%">Category</td><td><span class="badge badge-neutral">${escHtml(d.category)}</span></td></tr>
        <tr><td style="color:var(--text-muted)">Quantity</td><td><strong>${d.quantity} kg</strong></td></tr>
        <tr><td style="color:var(--text-muted)">Location</td><td>${escHtml(d.address)}</td></tr>
        <tr><td style="color:var(--text-muted)">Distance</td><td>${d.distanceKm} km away</td></tr>
        <tr><td style="color:var(--text-muted)">Best Before</td><td>${timeLeft}</td></tr>
        <tr><td style="color:var(--text-muted)">Quality Signed</td>
          <td>${d.qualitySigned
            ? '<svg class="svg-check" width="18" height="18" fill="none" stroke="var(--status-available)" stroke-width="2.5" viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>'
            : 'Not confirmed'}</td>
        </tr>
      </table>

      ${d.notes ? `
        <div>
          <p class="text-xs text-muted font-semi mb-2">Notes</p>
          <p class="text-sm" style="color:var(--text-secondary);line-height:1.7">${escHtml(d.notes)}</p>
        </div>
      ` : ''}

      <div class="progress-bar" style="height:6px">
        <div class="progress-bar__fill" style="--fill-target:${freshnessPercent(d.freshness)}%"></div>
      </div>
    </div>
  `;

  footer.innerHTML = `
    <button class="btn btn-ghost" id="modal-close-btn">Close</button>
    ${isAvail ? `<button class="btn btn-primary hold-to-claim" id="btn-claim" data-id="${d.id}" style="position:relative; overflow:hidden;">
      <div class="hold-progress" style="position:absolute; top:0; left:0; height:100%; width:0%; background:rgba(255,255,255,0.25); transition: width 1.5s linear;"></div>
      <div style="position:relative; z-index:1; display:flex; align-items:center; gap:8px;">
        <svg width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
        <span id="btn-claim-text">Hold to Claim</span>
      </div>
    </button>` : ''}
  `;

  document.getElementById('modal-close-btn')?.addEventListener('click', closeModal);
  
  const claimBtn = document.getElementById('btn-claim');
  if (claimBtn) {
    let holdTimeout;
    const progressEl = claimBtn.querySelector('.hold-progress');
    const textEl = document.getElementById('btn-claim-text');

    const startHold = (e) => {
      if (e.type === 'touchstart') e.preventDefault(); 
      if (claimBtn.disabled) return;
      progressEl.style.width = '100%';
      textEl.textContent = 'Keep Holding...';
      holdTimeout = setTimeout(async () => {
        claimBtn.disabled = true;
        textEl.textContent = 'Claiming...';
        try {
          await API.claimDonation(claimBtn.dataset.id);
          toast(`"${d.title}" claimed successfully. A volunteer will be assigned shortly.`, 'success');
          closeModal();
          refreshFeed();
        } catch (err) {
          toast('Failed to claim donation', 'error');
          stopHold();
          claimBtn.disabled = false;
        }
      }, 1500); // 1.5s hold time
    };

    const stopHold = () => {
      if (claimBtn.disabled) return;
      clearTimeout(holdTimeout);
      progressEl.style.width = '0%';
      textEl.textContent = 'Hold to Claim';
    };

    claimBtn.addEventListener('mousedown', startHold);
    claimBtn.addEventListener('touchstart', startHold);
    claimBtn.addEventListener('mouseup', stopHold);
    claimBtn.addEventListener('mouseleave', stopHold);
    claimBtn.addEventListener('touchend', stopHold);
  }

  overlay.classList.add('open');
  document.addEventListener('keydown', escClose);
}

function closeModal() {
  document.getElementById('donation-modal')?.classList.remove('open');
  document.removeEventListener('keydown', escClose);
}

function escClose(e) { if (e.key === 'Escape') closeModal(); }

function starRating(rating) {
  const full = Math.floor(rating);
  const partial = rating - full;
  let html = '';
  for (let i = 0; i < 5; i++) {
    const fill = i < full ? '#f59e0b' : (i === full && partial >= 0.5 ? '#f59e0b' : 'var(--border-muted)');
    html += `<svg width="12" height="12" viewBox="0 0 24 24" fill="${fill}"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`;
  }
  return html;
}
