/**
 * VeloFeed — donor.js
 * Donor portal: food listing form with geolocation,
 * freshness timestamp, quality sign-off.
 */
import { API } from './api.js';
import { toast } from './app.js';
import { getCategoryImage } from './recipient.js';

export function initDonor() {
  renderDonorPortal();
}

function renderDonorPortal() {
  const panel = document.getElementById('page-donor');
  if (!panel) return;

  panel.innerHTML = `
    <div class="section-header anim-fade-in">
      <p class="section-eyebrow">Donor Portal</p>
      <h2 class="section-title">List a Food Donation</h2>
      <p class="section-desc">Submit surplus food items for redistribution. All listings undergo automated freshness validation before being published to recipient dashboards.</p>
    </div>

    <div class="split-layout">
      <!-- Form -->
      <div class="card anim-fade-in">
        <div class="card-header">
          <div class="flex items-center gap-3">
            <span class="donor-icon">
              <svg width="20" height="20" fill="none" stroke="var(--accent)" stroke-width="2" viewBox="0 0 24 24">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
              </svg>
            </span>
            <div>
              <h4 style="font-size:var(--text-base);margin:0">New Food Listing</h4>
              <p class="text-muted text-xs" style="margin:0">Fields marked <span style="color:#ef4444">*</span> are required</p>
            </div>
          </div>
          <span class="badge badge-available">
            <span class="status-dot available"></span>
            Portal Open
          </span>
        </div>
        <div class="card-body">
          <form id="donor-form" novalidate>
            <div class="grid-2 mb-5">
              <div class="form-group" id="fg-title">
                <label class="form-label" for="f-title">Food Title <span class="required">*</span></label>
                <input class="form-control" id="f-title" type="text" placeholder="E.g. Cooked Rice & Dal" autocomplete="off" />
                <span class="form-error">Please enter a food title.</span>
              </div>
              <div class="form-group" id="fg-category">
                <label class="form-label" for="f-category">Category <span class="required">*</span></label>
                <select class="form-control" id="f-category">
                  <option value="">Select category</option>
                  <option value="Cooked Meals">Cooked Meals</option>
                  <option value="Produce">Produce &amp; Vegetables</option>
                  <option value="Bakery">Bakery &amp; Bread</option>
                  <option value="Dairy">Dairy Products</option>
                  <option value="Non-perishable">Non-perishable</option>
                  <option value="Beverages">Beverages</option>
                  <option value="Other">Other</option>
                </select>
                <span class="form-error">Please select a category.</span>
              </div>
            </div>

            <div class="grid-2 mb-5">
              <div class="form-group" id="fg-quantity">
                <label class="form-label" for="f-quantity">Quantity (kg) <span class="required">*</span></label>
                <input class="form-control" id="f-quantity" type="number" min="0.5" max="500" step="0.5" placeholder="e.g. 12" />
                <span class="form-error">Please enter a valid quantity.</span>
              </div>
              <div class="form-group" id="fg-freshness">
                <label class="form-label" for="f-freshness">Best Before <span class="required">*</span></label>
                <input class="form-control" id="f-freshness" type="datetime-local" />
                <span class="form-error">Please set a freshness timestamp.</span>
              </div>
            </div>

            <div class="form-group mb-5" id="fg-address">
              <label class="form-label" for="f-address">Pickup Address <span class="required">*</span></label>
              <div class="flex gap-2">
                <input class="form-control flex-1" id="f-address" type="text" placeholder="Full pickup address" />
                <button type="button" class="btn btn-ghost btn-sm" id="btn-geolocate" title="Use my current location" style="flex-shrink:0;gap:4px">
                  <svg width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                    <circle cx="12" cy="12" r="3"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4"/>
                  </svg>
                  Locate
                </button>
              </div>
              <span class="form-error">Please enter the pickup address.</span>
              <span class="form-hint" id="geo-hint"></span>
            </div>

            <div class="form-group mb-5">
              <label class="form-label" for="f-donor-name">Organisation / Donor Name <span class="required">*</span></label>
              <input class="form-control" id="f-donor-name" type="text" placeholder="e.g. Sunrise Community Kitchen" />
            </div>

            <div class="form-group mb-5">
              <label class="form-label" for="f-photo">Food Photo (Optional)</label>
              <input class="form-control" id="f-photo" type="file" accept="image/jpeg, image/png, image/webp" style="padding: 0.5rem; cursor: pointer;" />
              <span class="form-hint">Upload a real picture of the food to help recipients.</span>
            </div>

            <div class="form-group mb-5">
              <label class="form-label" for="f-notes">Notes &amp; Allergen Info</label>
              <textarea class="form-control" id="f-notes" placeholder="Describe contents, allergens, storage requirements..."></textarea>
              <span class="form-hint">Optional but recommended for recipient awareness.</span>
            </div>

            <div class="form-group mb-6">
              <label class="checkbox-wrap" for="f-quality">
                <input type="checkbox" id="f-quality" />
                <span class="checkbox-label">
                  <strong>Quality &amp; Safety Sign-Off</strong> — I confirm this food is safe for human consumption, correctly labelled, and meets local health standards. I accept responsibility for the accuracy of this submission.
                </span>
              </label>
            </div>

            <div class="flex gap-3">
              <button type="submit" class="btn btn-primary btn-lg" id="btn-submit-donation">
                <svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
                  <path d="M22 2L11 13"/><path d="M22 2L15 22 11 13 2 9l20-7z"/>
                </svg>
                Submit Listing
              </button>
              <button type="reset" class="btn btn-ghost" id="btn-reset-donation">Clear Form</button>
            </div>
          </form>
        </div>
      </div>

      <!-- Side panel: preview + tips -->
      <div class="flex flex-col gap-5">
        <!-- Preview card -->
        <div class="card anim-fade-in anim-delay-2" id="donor-preview">
          <div class="card-header">
            <h5 style="margin:0;font-size:var(--text-sm)">Live Preview</h5>
            <span class="badge badge-neutral">Draft</span>
          </div>
          <div class="card-body" id="preview-body">
            <div class="empty-state" style="padding:var(--sp-6) var(--sp-4)">
              <svg width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24" style="margin:0 auto var(--sp-3)">
                <rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>
              </svg>
              <p class="text-xs" style="color:var(--text-muted)">Fill in the form to see a preview</p>
            </div>
          </div>
        </div>

        <!-- Freshness info -->
        <div class="info-block anim-fade-in anim-delay-3">
          <h4>Freshness Scoring</h4>
          <p>Listings are automatically scored and ranked for recipients based on time remaining until expiry. Urgent items (under 2 hours) receive elevated visibility.</p>
        </div>

        <!-- Stats -->
        <div class="card anim-fade-in anim-delay-4">
          <div class="card-body">
            <p class="section-eyebrow" style="margin-bottom:var(--sp-4)">Today's Activity</p>
            <div class="flex flex-col gap-3" id="donor-today-stats">
              <div class="flex justify-between items-center">
                <span class="text-sm" style="color:var(--text-secondary)">Listings submitted</span>
                <span class="font-semi text-accent">24</span>
              </div>
              <div class="flex justify-between items-center">
                <span class="text-sm" style="color:var(--text-secondary)">Kg diverted today</span>
                <span class="font-semi text-accent">412</span>
              </div>
              <div class="flex justify-between items-center">
                <span class="text-sm" style="color:var(--text-secondary)">Active donors</span>
                <span class="font-semi text-accent">134</span>
              </div>
            </div>
          </div>
        </div>
        </div>
      </div>
    </div>

    <!-- My Active Listings -->
    <div class="mt-6">
      <div class="section-header" style="margin-bottom:var(--sp-4)">
        <h3 class="section-title" style="font-size:1.25rem">My Active Listings</h3>
      </div>
      <div id="my-listings-container" class="grid-auto anim-fade-in"></div>
    </div>
  `;

  bindDonorForm();
  bindGeolocation();
  bindLivePreview();
  renderMyListings();
}

// ─── Form Binding ──────────────────────────────────────────────────
function bindDonorForm() {
  const form = document.getElementById('donor-form');
  if (!form) return;

  // Default freshness to +4h
  const freshnessInput = document.getElementById('f-freshness');
  if (freshnessInput) {
    const d = new Date(Date.now() + 4 * 3600000);
    freshnessInput.value = d.toISOString().slice(0, 16);
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validateDonorForm()) return;

    const btn = document.getElementById('btn-submit-donation');
    btn.disabled = true;
    btn.innerHTML = `
      <svg class="svg-spinner" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
        <circle cx="12" cy="12" r="10" stroke-dasharray="60" stroke-dashoffset="20" stroke-linecap="round"/>
      </svg>
      Submitting...
    `;

    try {
      const donation = await API.createDonation({
        title:    document.getElementById('f-title').value.trim(),
        category: document.getElementById('f-category').value,
        quantity: parseFloat(document.getElementById('f-quantity').value),
        unit: 'kg',
        donor:    document.getElementById('f-donor-name').value.trim() || 'Anonymous Donor',
        donorRating: 4.5,
        address:  document.getElementById('f-address').value.trim(),
        lat:      window.__vf_geo?.lat ?? 18.5204,
        lon:      window.__vf_geo?.lon ?? 73.8567,
        freshness:document.getElementById('f-freshness').value,
        notes:    document.getElementById('f-notes').value.trim(),
        photo:    window.__vf_photo || null,
        urgent:   false,
      });

      // Save to localStorage
      const myDonations = JSON.parse(localStorage.getItem('my_donations') || '[]');
      myDonations.push(donation.id);
      localStorage.setItem('my_donations', JSON.stringify(myDonations));

      toast(`Listing "${donation.title}" submitted successfully.`, 'success');
      form.reset();
      window.__vf_photo = null;
      document.getElementById('f-freshness').value = new Date(Date.now() + 4 * 3600000).toISOString().slice(0, 16);
      updatePreview();
      renderMyListings();

      // Reset recipient status filter to "All" so new listing is visible,
      // then trigger an immediate refresh of the recipient dashboard.
      const statusFilter = document.getElementById('status-filter');
      if (statusFilter) statusFilter.value = '';
      window.__vf_recipient_refresh?.();
    } catch (err) {
      toast('Submission failed. Please try again.', 'error');
    } finally {
      btn.disabled = false;
      btn.innerHTML = `
        <svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
          <path d="M22 2L11 13"/><path d="M22 2L15 22 11 13 2 9l20-7z"/>
        </svg>
        Submit Listing
      `;
    }
  });
}

function validateDonorForm() {
  let valid = true;

  const fields = [
    { id: 'f-title',     groupId: 'fg-title',    test: v => v.length >= 3 },
    { id: 'f-category',  groupId: 'fg-category',  test: v => v !== '' },
    { id: 'f-quantity',  groupId: 'fg-quantity',  test: v => !isNaN(v) && parseFloat(v) > 0 },
    { id: 'f-freshness', groupId: 'fg-freshness', test: v => v !== '' && new Date(v) > new Date() },
    { id: 'f-address',   groupId: 'fg-address',   test: v => v.length >= 5 },
  ];

  fields.forEach(({ id, groupId, test }) => {
    const input = document.getElementById(id);
    const group = document.getElementById(groupId);
    if (!input || !group) return;
    const ok = test(input.value.trim());
    group.classList.toggle('has-error', !ok);
    input.classList.toggle('error', !ok);
    if (!ok) valid = false;
  });

  if (!document.getElementById('f-quality')?.checked) {
    toast('Please confirm the Quality & Safety Sign-Off before submitting.', 'warning');
    valid = false;
  }
  return valid;
}

// ─── Geolocation ───────────────────────────────────────────────────
function bindGeolocation() {
  const btn = document.getElementById('btn-geolocate');
  if (!btn) return;
  btn.addEventListener('click', () => {
    if (!navigator.geolocation) {
      toast('Geolocation not supported by your browser.', 'warning');
      return;
    }
    btn.disabled = true;
    btn.innerHTML = `
      <svg class="svg-spinner" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
        <circle cx="12" cy="12" r="10" stroke-dasharray="60" stroke-dashoffset="20" stroke-linecap="round"/>
      </svg>
    `;
    navigator.geolocation.getCurrentPosition(
      pos => {
        window.__vf_geo = { lat: pos.coords.latitude, lon: pos.coords.longitude };
        const hint = document.getElementById('geo-hint');
        if (hint) hint.textContent = `Location captured: ${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`;
        const addr = document.getElementById('f-address');
        if (addr && !addr.value) addr.value = 'Current Location';
        toast('Location captured successfully.', 'success');
        btn.disabled = false;
        btn.innerHTML = `
          <svg width="15" height="15" fill="none" stroke="var(--accent)" stroke-width="2" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="3"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4"/>
          </svg>
          Located
        `;
      },
      () => {
        toast('Unable to retrieve location. Enter address manually.', 'warning');
        btn.disabled = false;
        btn.innerHTML = `
          <svg width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="3"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4"/>
          </svg>
          Locate
        `;
      }
    );
  });
}

// ─── My Listings ───────────────────────────────────────────────────
async function renderMyListings() {
  const container = document.getElementById('my-listings-container');
  if (!container) return;

  const myDonationIds = JSON.parse(localStorage.getItem('my_donations') || '[]');
  if (myDonationIds.length === 0) {
    container.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1; padding: var(--sp-6);">
        <p class="text-sm" style="color:var(--text-muted)">You haven't submitted any listings yet.</p>
      </div>`;
    return;
  }

  // Fetch all donations to find ours (since backend is memory-only, we can just fetch all)
  const allDonations = await API.getDonations(18.5204, 73.8567, 1000); 
  const myActive = allDonations.filter(d => myDonationIds.includes(d.id));

  if (myActive.length === 0) {
    container.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1; padding: var(--sp-6);">
        <p class="text-sm" style="color:var(--text-muted)">All your listings have been collected or deleted.</p>
      </div>`;
    return;
  }

  container.innerHTML = myActive.map(d => {
    const statusClass = { available: 'badge-available', reserved: 'badge-reserved', collected: 'badge-collected' }[d.status] ?? 'badge-neutral';
    const statusLabel = d.status.charAt(0).toUpperCase() + d.status.slice(1);
    const imageSrc = d.photo || getCategoryImage(d.title, d.category);
    return `
      <div class="card" style="display:flex; flex-direction:column;">
        <div style="height: 120px; background: url('${imageSrc}') center/cover; border-radius: var(--radius) var(--radius) 0 0;"></div>
        <div class="card-body" style="flex:1;">
          <div class="flex justify-between items-start mb-2">
            <h4 style="margin:0; font-size:var(--text-base);">${escHtml(d.title)}</h4>
            <span class="badge ${statusClass}">${statusLabel}</span>
          </div>
          <p class="text-xs text-muted mb-4">${d.quantity} kg • ${d.category}</p>
          <div class="flex justify-end">
            <button class="btn btn-sm btn-danger btn-delete-listing" data-id="${d.id}">Delete</button>
          </div>
        </div>
      </div>
    `;
  }).join('');

  container.querySelectorAll('.btn-delete-listing').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const id = e.target.dataset.id;
      if (!confirm('Are you sure you want to delete this listing?')) return;
      e.target.disabled = true;
      e.target.textContent = 'Deleting...';
      try {
        await API.deleteDonation(id);
        toast('Listing deleted.', 'success');
        renderMyListings();
        window.__vf_recipient_refresh?.();
      } catch (err) {
        toast('Failed to delete listing.', 'error');
        e.target.disabled = false;
        e.target.textContent = 'Delete';
      }
    });
  });
}

// ─── Live Preview ──────────────────────────────────────────────────
function bindLivePreview() {
  const fields = ['f-title', 'f-category', 'f-quantity', 'f-freshness', 'f-address', 'f-notes'];
  fields.forEach(id => {
    const el = document.getElementById(id);
    el?.addEventListener('input', updatePreview);
    el?.addEventListener('change', updatePreview);
  });

  const photoEl = document.getElementById('f-photo');
  if (photoEl) {
    photoEl.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (re) => {
          window.__vf_photo = re.target.result;
          updatePreview();
        };
        reader.readAsDataURL(file);
      } else {
        window.__vf_photo = null;
        updatePreview();
      }
    });
  }
}

function updatePreview() {
  const title    = document.getElementById('f-title')?.value.trim();
  const category = document.getElementById('f-category')?.value;
  const quantity = document.getElementById('f-quantity')?.value;
  const freshness= document.getElementById('f-freshness')?.value;
  const address  = document.getElementById('f-address')?.value.trim();
  const notes    = document.getElementById('f-notes')?.value.trim();

  if (!title) {
    document.getElementById('preview-body').innerHTML = `
      <div class="empty-state" style="padding:var(--sp-6) var(--sp-4)">
        <svg width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24" style="margin:0 auto var(--sp-3)">
          <rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>
        </svg>
        <p class="text-xs" style="color:var(--text-muted)">Fill in the form to see a preview</p>
      </div>`;
    return;
  }

  const timeLeft = freshness ? timeRemainingLabel(new Date(freshness)) : 'Not set';
  const isUrgent = freshness && (new Date(freshness) - Date.now()) < 2 * 3600000;
  const imageSrc = window.__vf_photo || getCategoryImage(title || 'Food item', category);

  document.getElementById('preview-body').innerHTML = `
    <div class="donation-card" style="cursor:default;margin:0;border:1px solid var(--border-subtle);padding:0;box-shadow:none">
      ${isUrgent ? '<div class="donation-card__urgent-badge">Urgent</div>' : ''}
      <div class="donation-card__img-wrap" style="height: 140px;">
        <img class="donation-card__img" src="${imageSrc}" alt="Preview" loading="lazy" onerror="this.onerror=null; this.src='data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjOWNhM2FmIiBzdHJva2Utd2lkdGg9IjIiPjxwYXRoIGQ9Ik0yIDEzaDIwTTQgMTNjMCA0LjQxOCAzLjU4MiA4IDggOHM4LTMuNTgyIDgtOE0xMiAydjEwTTggNXY1TTE2IDV2NSIvPjwvc3ZnPg=='; this.style.padding='2rem';" style="background:#e5e7eb; object-fit: cover; object-position: center;">
        <div class="donation-card__img-overlay">
          <span style="font-size:0.85rem;font-weight:700">${timeLeft} left</span>
          <span style="font-size:0.75rem;opacity:0.9">0.0 km away</span>
        </div>
      </div>
      <div class="donation-card__body">
        <div class="donation-card__title-row">
          <div>
            <div class="donation-card__title">${escHtml(title) || 'Unnamed Item'}</div>
            <div class="donation-card__donor">Preview Mode</div>
          </div>
        </div>
        <div class="donation-card__meta">
          <span>${category ? escHtml(category) : 'Category'} • ${quantity ? quantity : '0'} kg</span>
        </div>
        ${notes ? `<p style="font-size:var(--text-xs);color:var(--text-muted);margin-top:var(--sp-2)">${escHtml(notes)}</p>` : ''}
      </div>
    </div>
  `;
}

function timeRemainingLabel(date) {
  const ms = date - Date.now();
  if (ms < 0) return 'Expired';
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  if (h > 24) return `${Math.floor(h / 24)}d ${h % 24}h remaining`;
  if (h > 0)  return `${h}h ${m}m remaining`;
  return `${m}m remaining`;
}

function escHtml(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

export { escHtml, timeRemainingLabel };
