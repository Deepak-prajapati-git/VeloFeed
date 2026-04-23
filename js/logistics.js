/**
 * VeloFeed — logistics.js
 * Volunteer coordination, delivery pipeline, animated SVG route.
 */
import { API, Store } from './api.js';
import { toast } from './app.js';
import { escHtml } from './donor.js';

export function initLogistics() {
  renderLogistics();
  // Map needs to be instantiated after the element is visible
  setTimeout(initLeafletMap, 50);
}

let logisticsMap = null;

function renderLogistics() {
  const panel = document.getElementById('page-logistics');
  if (!panel) return;

  panel.innerHTML = `
    <div class="section-header anim-fade-in">
      <p class="section-eyebrow">Logistics Module</p>
      <h2 class="section-title">Last-Mile Coordination</h2>
      <p class="section-desc">Manage volunteer assignments, track deliveries through the pipeline, and visualise optimised routes for active missions.</p>
    </div>

    <div class="grid-2 mb-8">
      <!-- Delivery Pipeline -->
      <div class="card anim-fade-in">
        <div class="card-header">
          <h5 style="margin:0">Active Deliveries</h5>
          <button class="btn btn-ghost btn-sm" id="btn-refresh-deliveries">
            <svg width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path d="M23 4v6h-6"/><path d="M1 20v-6h6"/>
              <path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/>
            </svg>
            Refresh
          </button>
        </div>
        <div class="card-body" style="padding:0" id="deliveries-list">
          ${renderDeliveriesSkeleton()}
        </div>
      </div>

      <!-- Route Visualisation -->
      <div class="card anim-fade-in anim-delay-2">
        <div class="card-header">
          <h5 style="margin:0">Route Visualisation</h5>
          <span class="badge badge-transit">
            <span class="status-dot transit"></span>
            En Route
          </span>
        </div>
        <div class="card-body">
          ${renderRouteSVG()}
          <div class="flex gap-4 mt-5" style="flex-wrap:wrap">
            <div class="flex items-center gap-2">
              <div style="width:10px;height:10px;border-radius:50%;background:var(--accent)"></div>
              <span class="text-xs text-muted">Pickup point</span>
            </div>
            <div class="flex items-center gap-2">
              <div style="width:10px;height:10px;border-radius:50%;background:#3b82f6"></div>
              <span class="text-xs text-muted">Drop-off point</span>
            </div>
            <div class="flex items-center gap-2">
              <div style="width:10px;height:10px;border-radius:50%;background:var(--status-reserved)"></div>
              <span class="text-xs text-muted">Volunteer position</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Volunteer Roster -->
    <div class="flex justify-between items-center mb-5 anim-fade-in">
      <div>
        <h3 style="font-size:var(--text-lg);margin:0">Volunteer Roster</h3>
        <p class="text-xs text-muted mt-1">Available last-mile volunteers in your region</p>
      </div>
      <button class="btn btn-secondary" id="btn-open-vol-form">
        <svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
          <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
        </svg>
        Register Volunteer
      </button>
    </div>

    <div id="volunteers-grid" class="grid-auto anim-fade-in anim-delay-2">
      ${renderVolunteersSkeleton()}
    </div>

    <!-- Volunteer registration modal -->
    <div class="modal-overlay" id="vol-modal">
      <div class="modal" role="dialog">
        <div class="modal-header">
          <h3 class="modal-title">Register as Volunteer</h3>
          <button class="btn-icon" id="vol-modal-close" aria-label="Close">
            <svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
              <path d="M18 6L6 18M6 6l12 12"/>
            </svg>
          </button>
        </div>
        <div class="modal-body">
          <form id="vol-form" class="flex flex-col gap-5" novalidate>
            <div class="grid-2">
              <div class="form-group">
                <label class="form-label" for="v-name">Full Name <span class="required">*</span></label>
                <input class="form-control" id="v-name" type="text" placeholder="Your name" />
              </div>
              <div class="form-group">
                <label class="form-label" for="v-phone">Phone Number</label>
                <input class="form-control" id="v-phone" type="tel" placeholder="+91 XXXXX XXXXX" />
              </div>
            </div>
            <div class="grid-2">
              <div class="form-group">
                <label class="form-label" for="v-vehicle">Vehicle Type <span class="required">*</span></label>
                <select class="form-control" id="v-vehicle">
                  <option value="">Select vehicle</option>
                  <option value="Bicycle">Bicycle</option>
                  <option value="Two-Wheeler">Two-Wheeler</option>
                  <option value="Car">Car</option>
                  <option value="Van">Van</option>
                  <option value="Truck">Truck</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="v-zone">Operating Zone</label>
                <input class="form-control" id="v-zone" type="text" placeholder="e.g. North Bengaluru" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="v-availability">Availability Window</label>
              <input class="form-control" id="v-availability" type="text" placeholder="e.g. Weekdays 6 AM – 10 AM" />
            </div>
            <label class="checkbox-wrap" for="v-terms">
              <input type="checkbox" id="v-terms" />
              <span class="checkbox-label">I agree to VeloFeed's volunteer code of conduct and data handling policy.</span>
            </label>
          </form>
        </div>
        <div class="modal-footer">
          <button class="btn btn-ghost" id="vol-form-cancel">Cancel</button>
          <button class="btn btn-primary" id="btn-submit-vol">
            <svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
              <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/>
              <circle cx="12" cy="7" r="4"/>
            </svg>
            Register
          </button>
        </div>
      </div>
    </div>
  `;

  bindLogistics();
  loadDeliveries();
  loadVolunteers();
}

// ─── Leaflet Map Integration ────────────────────────────────────────────
function renderRouteSVG() {
  return `<div id="leaflet-map" style="width:100%;height:220px;border-radius:var(--radius);border:1px solid var(--border-subtle);z-index:1;"></div>`;
}

function initLeafletMap() {
  const mapEl = document.getElementById('leaflet-map');
  if (!mapEl || !window.L) return;
  
  if (logisticsMap) {
    logisticsMap.remove();
  }
  
  // Pune coordinates
  logisticsMap = L.map('leaflet-map').setView([18.5204, 73.8567], 11);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© OpenStreetMap'
  }).addTo(logisticsMap);

  // Add dummy markers for the pipeline representing Pune to Pimpri-Chinchwad
  const pickupHtml = `<div style="width:12px;height:12px;background:var(--accent);border-radius:50%;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,0.3)"></div>`;
  const dropoffHtml = `<div style="width:12px;height:12px;background:#3b82f6;border-radius:50%;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,0.3)"></div>`;
  const volHtml = `<div style="width:14px;height:14px;background:#f59e0b;border-radius:2px;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,0.3)"></div>`;

  const pickupIcon = L.divIcon({ html: pickupHtml, className: '', iconSize: [12,12], iconAnchor: [6,6] });
  const dropoffIcon = L.divIcon({ html: dropoffHtml, className: '', iconSize: [12,12], iconAnchor: [6,6] });
  const volIcon = L.divIcon({ html: volHtml, className: '', iconSize: [14,14], iconAnchor: [7,7] });

  const p1 = [18.5204, 73.8567];
  const p2 = [18.6298, 73.7997];
  const v1 = [18.5750, 73.8250];

  const pickupMarker = L.marker(p1, {icon: pickupIcon}).addTo(logisticsMap).bindPopup('<b>Pickup</b><br>Shivajinagar');
  const dropoffMarker = L.marker(p2, {icon: dropoffIcon}).addTo(logisticsMap).bindPopup('<b>Drop-off</b><br>Pimpri-Chinchwad');
  L.marker(v1, {icon: volIcon}).addTo(logisticsMap).bindPopup('<b>Volunteer</b><br>En Route');
  
  const latlngs = [p1, v1, p2];
  L.polyline(latlngs, {color: 'var(--accent)', weight: 3, dashArray: '5, 5'}).addTo(logisticsMap);

  const group = new L.featureGroup([pickupMarker, dropoffMarker]);
  logisticsMap.fitBounds(group.getBounds(), { padding: [30, 30] });
}

// ─── Deliveries ────────────────────────────────────────────────────
async function loadDeliveries() {
  const list = document.getElementById('deliveries-list');
  if (!list) return;
  const deliveries = await API.getDeliveries();
  if (deliveries.length === 0) {
    list.innerHTML = `<div class="empty-state"><p class="text-sm">No active deliveries.</p></div>`;
    return;
  }
  list.innerHTML = deliveries.map(d => renderDeliveryRow(d)).join('');
  list.querySelectorAll('[data-del-status]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const { delId, nextStatus } = btn.dataset;
      btn.disabled = true;
      await API.updateDeliveryStatus(delId, nextStatus);
      toast(`Delivery status updated to "${nextStatus}".`, 'success');
      loadDeliveries();
    });
  });
}

function renderDeliveryRow(d) {
  const statusMap = {
    unassigned: { label: 'Unassigned', class: 'badge-neutral',   dot: '' },
    assigned:   { label: 'Assigned',   class: 'badge-available', dot: 'available' },
    'en-route': { label: 'En Route',   class: 'badge-transit',   dot: 'transit' },
    delivered:  { label: 'Delivered',  class: 'badge-collected', dot: 'collected' },
  };
  const sm = statusMap[d.status] || statusMap.unassigned;
  const nextMap = { unassigned: 'assigned', assigned: 'en-route', 'en-route': 'delivered' };
  const next = nextMap[d.status];

  return `
    <div class="flex flex-col gap-3 p-5" style="border-bottom:1px solid var(--border-subtle)">
      <div class="flex justify-between items-start gap-3">
        <div>
          <p class="font-semi text-sm" style="color:var(--text-primary)">${escHtml(d.donationTitle)}</p>
          <p class="text-xs text-muted mt-1">${escHtml(d.pickup)} → ${escHtml(d.dropoff)}</p>
        </div>
        <span class="badge ${sm.class}">
          ${sm.dot ? `<span class="status-dot ${sm.dot}"></span>` : ''}
          ${sm.label}
        </span>
      </div>
      <!-- Mini pipeline -->
      <div class="pipeline">
        ${['unassigned','assigned','en-route','delivered'].map((st, i) => {
          const steps = ['unassigned','assigned','en-route','delivered'];
          const curIdx = steps.indexOf(d.status);
          const cls = i < curIdx ? 'done' : i === curIdx ? 'active' : '';
          const labels = { unassigned:'Pending', assigned:'Assigned', 'en-route':'En Route', delivered:'Delivered' };
          return `<div class="pipeline-step ${cls}">
            <div class="pipeline-node">
              ${i < curIdx ? `<svg width="10" height="10" fill="none" stroke="var(--accent)" stroke-width="2.5" viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>` : ''}
            </div>
            <span class="pipeline-label">${labels[st]}</span>
          </div>`;
        }).join('')}
      </div>
      ${next ? `<div class="flex justify-end">
        <button class="btn btn-secondary btn-sm" data-del-id="${d.id}" data-next-status="${next}">
          Advance to ${next.charAt(0).toUpperCase() + next.slice(1)}
        </button>
      </div>` : ''}
    </div>
  `;
}

function renderDeliveriesSkeleton() {
  return Array.from({length:3}, () => `
    <div style="padding:var(--sp-5);border-bottom:1px solid var(--border-subtle)">
      <div class="skeleton" style="height:12px;width:60%;margin-bottom:8px"></div>
      <div class="skeleton" style="height:10px;width:80%"></div>
    </div>
  `).join('');
}

// ─── Volunteers ───────────────────────────────────────────────────
async function loadVolunteers() {
  const grid = document.getElementById('volunteers-grid');
  if (!grid) return;
  const vols = await API.getVolunteers();
  if (!vols.length) {
    grid.innerHTML = `<div class="empty-state"><p>No volunteers registered yet.</p></div>`;
    return;
  }
  grid.innerHTML = vols.map((v, i) => renderVolunteerCard(v, i)).join('');
}

function renderVolunteerCard(v, i) {
  const initials = v.name.split(' ').map(n => n[0]).join('').slice(0, 2);
  return `
    <div class="volunteer-card anim-fade-in anim-delay-${Math.min(i + 1, 5)}">
      <div class="volunteer-avatar">${initials}</div>
      <div class="volunteer-info">
        <div class="volunteer-name">${escHtml(v.name)}</div>
        <div class="volunteer-meta">${escHtml(v.vehicle)} · ${escHtml(v.zone || 'General')}</div>
        <div class="volunteer-meta">${v.deliveries} deliveries completed</div>
      </div>
      <div class="flex flex-col items-end gap-2">
        <span class="badge ${v.available ? 'badge-available' : 'badge-neutral'}">
          ${v.available ? '<span class="status-dot available"></span> Available' : 'Off Duty'}
        </span>
        <span class="text-xs text-muted">Since ${v.joinedAt}</span>
      </div>
    </div>
  `;
}

function renderVolunteersSkeleton() {
  return Array.from({length:3}, () => `
    <div class="volunteer-card">
      <div class="skeleton" style="width:44px;height:44px;border-radius:50%;flex-shrink:0"></div>
      <div class="flex-1"><div class="skeleton" style="height:12px;width:60%;margin-bottom:8px"></div><div class="skeleton" style="height:10px;width:80%"></div></div>
    </div>
  `).join('');
}

// ─── Bindings ──────────────────────────────────────────────────────
function bindLogistics() {
  document.getElementById('btn-open-vol-form')?.addEventListener('click', () => {
    document.getElementById('vol-modal')?.classList.add('open');
  });
  const close = () => document.getElementById('vol-modal')?.classList.remove('open');
  document.getElementById('vol-modal-close')?.addEventListener('click', close);
  document.getElementById('vol-form-cancel')?.addEventListener('click', close);
  document.getElementById('vol-modal')?.addEventListener('click', e => {
    if (e.target.id === 'vol-modal') close();
  });

  document.getElementById('btn-refresh-deliveries')?.addEventListener('click', loadDeliveries);

  document.getElementById('btn-submit-vol')?.addEventListener('click', async () => {
    const name    = document.getElementById('v-name')?.value.trim();
    const vehicle = document.getElementById('v-vehicle')?.value;
    const terms   = document.getElementById('v-terms')?.checked;
    if (!name || !vehicle) { toast('Name and vehicle type are required.', 'warning'); return; }
    if (!terms) { toast('Please accept the volunteer code of conduct.', 'warning'); return; }

    const btn = document.getElementById('btn-submit-vol');
    btn.disabled = true;
    await API.registerVolunteer({
      name,
      vehicle,
      phone:        document.getElementById('v-phone')?.value.trim(),
      zone:         document.getElementById('v-zone')?.value.trim() || 'General',
      availability: document.getElementById('v-availability')?.value.trim(),
      available:    true,
    });
    toast(`${name} registered as a volunteer.`, 'success');
    document.getElementById('vol-modal')?.classList.remove('open');
    document.getElementById('vol-form')?.reset();
    btn.disabled = false;
    loadVolunteers();
  });
}
