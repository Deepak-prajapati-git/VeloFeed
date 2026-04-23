/**
 * VeloFeed — info.js
 * Information / About page: architecture, methodology, credits.
 */

export function initInfo() {
  renderInfo();
}

function renderInfo() {
  const panel = document.getElementById('page-info');
  if (!panel) return;

  panel.innerHTML = `
    <div class="section-header anim-fade-in">
      <p class="section-eyebrow">About VeloFeed</p>
      <h2 class="section-title">Technical Architecture &amp; Methodology</h2>
      <p class="section-desc">A transparent look at how VeloFeed routes surplus food to those in need — the algorithms, infrastructure, and principles behind every delivery.</p>
    </div>

    <div class="grid-2 mb-8">
      <!-- Architecture diagram -->
      <div class="card anim-fade-in">
        <div class="card-header">
          <h5 style="margin:0">System Architecture</h5>
          <span class="badge badge-neutral">Diagram</span>
        </div>
        <div class="card-body">
          ${renderArchitectureSVG()}
        </div>
      </div>

      <!-- Technology stack -->
      <div class="card anim-fade-in anim-delay-2">
        <div class="card-header">
          <h5 style="margin:0">Technology Stack</h5>
        </div>
        <div class="card-body">
          <table class="data-table">
            <thead>
              <tr><th>Layer</th><th>Technology</th><th>Role</th></tr>
            </thead>
            <tbody>
              <tr><td>Frontend</td><td><span class="badge badge-neutral">HTML5 / CSS3 / JS</span></td><td>SPA shell, UI rendering</td></tr>
              <tr><td>State</td><td><span class="badge badge-neutral">ES Modules</span></td><td>Reactive in-memory store</td></tr>
              <tr><td>Charts</td><td><span class="badge badge-neutral">Chart.js 4</span></td><td>Impact visualisations</td></tr>
              <tr><td>Algorithm</td><td><span class="badge badge-available">Python / JS</span></td><td>Haversine proximity</td></tr>
              <tr><td>Backend</td><td><span class="badge badge-neutral">Flask (Python)</span></td><td>REST API (optional)</td></tr>
              <tr><td>Hosting</td><td><span class="badge badge-neutral">GitHub Pages</span></td><td>Static deployment</td></tr>
              <tr><td>Fonts</td><td><span class="badge badge-neutral">Google Fonts — Inter</span></td><td>Typography</td></tr>
              <tr><td>Geolocation</td><td><span class="badge badge-neutral">Browser API</span></td><td>Donor positioning</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Proximity algorithm -->
    <div class="card mb-6 anim-fade-in">
      <div class="card-header">
        <h5 style="margin:0">Proximity Matching Algorithm</h5>
        <span class="badge badge-available">Haversine Formula</span>
      </div>
      <div class="card-body">
        <div class="grid-2">
          <div>
            <p class="text-sm" style="color:var(--text-secondary);line-height:1.75;margin-bottom:var(--sp-4)">
              VeloFeed uses the <strong style="color:var(--text-primary)">Haversine formula</strong> to compute great-circle distances between donors and recipients on Earth's curved surface. All donations are ranked by proximity and filtered within a configurable radius (default 25 km).
            </p>
            <div class="info-block" style="margin:0">
              <h4>Scoring Pipeline</h4>
              <ul>
                <li>Capture donor GPS coordinates via browser Geolocation API</li>
                <li>Compute Haversine distance to each active donation</li>
                <li>Apply freshness decay: urgent items score +30% boost</li>
                <li>Filter by radius, sort ascending by combined score</li>
                <li>Return ranked list to recipient dashboard</li>
              </ul>
            </div>
          </div>
          <div>
            <p class="text-xs text-muted mb-3 font-semi" style="text-transform:uppercase;letter-spacing:.06em">Python Implementation</p>
            <div class="code-block">from math import radians, sin, cos, sqrt, atan2

def haversine(lat1, lon1, lat2, lon2):
    R = 6371  # Earth radius km
    dlat = radians(lat2 - lat1)
    dlon = radians(lon2 - lon1)
    a = (sin(dlat/2)**2 +
         cos(radians(lat1)) *
         cos(radians(lat2)) *
         sin(dlon/2)**2)
    return R * 2 * atan2(sqrt(a), sqrt(1 - a))

def rank_donations(user_lat, user_lon,
                   donations, radius_km=25):
    scored = []
    for d in donations:
        dist = haversine(
            user_lat, user_lon,
            d['lat'], d['lon']
        )
        if dist &lt;= radius_km:
            scored.append({
                **d,
                'distance_km': round(dist, 2)
            })
    return sorted(scored,
        key=lambda x: x['distance_km'])</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Design principles -->
    <div class="grid-3 mb-8">
      <div class="info-block anim-fade-in">
        <h4>Freshness Scoring</h4>
        <p>Every listing carries a "best before" timestamp. Items expiring within 2 hours are automatically elevated as Urgent and receive visual priority treatment across all dashboards.</p>
      </div>
      <div class="info-block anim-fade-in anim-delay-2">
        <h4>Quality Gate</h4>
        <p>Donors must digitally sign off on food safety before a listing goes live. All submissions are logged with donor identity, GPS, and timestamp for full audit trail.</p>
      </div>
      <div class="info-block anim-fade-in anim-delay-3">
        <h4>Last-Mile Logic</h4>
        <p>Volunteer assignment prioritises available couriers by zone overlap with pickup–dropoff coordinates. The system displays optimised routes using SVG-rendered path visualisations.</p>
      </div>
    </div>

    <!-- Workflow diagram -->
    <div class="card mb-8 anim-fade-in">
      <div class="card-header">
        <h5 style="margin:0">Redistribution Workflow</h5>
      </div>
      <div class="card-body">
        ${renderWorkflowSVG()}
      </div>
    </div>

    <!-- Project credits -->
    <div class="card anim-fade-in">
      <div class="card-header">
        <h5 style="margin:0">Project Credits</h5>
        <span class="badge badge-available">VeloFeed v1.0</span>
      </div>
      <div class="card-body">
        <div class="grid-2">
          <div>
            <p class="section-eyebrow mb-4">Core Team</p>
            <table class="data-table">
              <tbody>
                <tr><td class="font-semi" style="color:var(--text-primary)">Platform Design &amp; Engineering</td><td>VeloFeed Core Team</td></tr>
                <tr><td class="font-semi" style="color:var(--text-primary)">Proximity Algorithm</td><td>William Shakespeare (1600 AD)</td></tr>
                <tr><td class="font-semi" style="color:var(--text-primary)">UI/UX Direction</td><td>Antigravity Framework</td></tr>
                <tr><td class="font-semi" style="color:var(--text-primary)">Data Visualisation</td><td>Chart.js Open Source</td></tr>
                <tr><td class="font-semi" style="color:var(--text-primary)">Typography</td><td>Google Fonts — Inter</td></tr>
              </tbody>
            </table>
          </div>
          <div>
            <p class="section-eyebrow mb-4">Open Source &amp; Licences</p>
            <div class="tag-list mb-4">
              <span class="tag">MIT Licence</span>
              <span class="tag">Chart.js 4.4</span>
              <span class="tag">Inter Font (OFL)</span>
              <span class="tag">Python 3.x</span>
              <span class="tag">Flask BSD</span>
              <span class="tag">GitHub Pages</span>
            </div>
            <p class="text-xs text-muted" style="line-height:1.7">
              VeloFeed is an open-source initiative. All code is freely available for redistribution and modification under the MIT Licence. Contributions, forks, and pull requests are welcome via the project repository.
            </p>
          </div>
        </div>
      </div>
    </div>
  `;
}

// ─── Architecture SVG ──────────────────────────────────────────────
function renderArchitectureSVG() {
  return `
    <svg viewBox="0 0 360 220" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto">
      <defs>
        <marker id="arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
          <path d="M0,0 L0,6 L8,3 z" fill="var(--accent)"/>
        </marker>
      </defs>

      <!-- Donor -->
      <rect x="10" y="80" width="80" height="40" rx="8" fill="var(--accent-subtle)" stroke="var(--accent)" stroke-width="1.5"/>
      <text x="50" y="97" text-anchor="middle" font-size="9" fill="var(--accent)" font-family="Inter,sans-serif" font-weight="700">DONOR</text>
      <text x="50" y="110" text-anchor="middle" font-size="7.5" fill="var(--text-muted)" font-family="Inter,sans-serif">Portal + Geolocation</text>

      <!-- Arrow: Donor -> API -->
      <line x1="90" y1="100" x2="128" y2="100" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#arrow)" stroke-dasharray="4 2"/>

      <!-- API / State -->
      <rect x="130" y="60" width="100" height="80" rx="8" fill="var(--bg-elevated)" stroke="var(--border-muted)" stroke-width="1.5"/>
      <text x="180" y="90" text-anchor="middle" font-size="9" fill="var(--text-primary)" font-family="Inter,sans-serif" font-weight="700">STATE MANAGER</text>
      <text x="180" y="105" text-anchor="middle" font-size="7.5" fill="var(--text-muted)" font-family="Inter,sans-serif">Haversine Proximity</text>
      <text x="180" y="118" text-anchor="middle" font-size="7.5" fill="var(--text-muted)" font-family="Inter,sans-serif">In-Memory Store</text>
      <text x="180" y="131" text-anchor="middle" font-size="7.5" fill="var(--text-muted)" font-family="Inter,sans-serif">Event Bus</text>

      <!-- Arrow: API -> Recipient -->
      <line x1="230" y1="100" x2="268" y2="100" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#arrow)" stroke-dasharray="4 2"/>

      <!-- Recipient -->
      <rect x="270" y="80" width="80" height="40" rx="8" fill="rgba(59,130,246,0.1)" stroke="#3b82f6" stroke-width="1.5"/>
      <text x="310" y="97" text-anchor="middle" font-size="9" fill="#3b82f6" font-family="Inter,sans-serif" font-weight="700">RECIPIENT</text>
      <text x="310" y="110" text-anchor="middle" font-size="7.5" fill="var(--text-muted)" font-family="Inter,sans-serif">Dashboard + Claim</text>

      <!-- Arrow: API -> Logistics -->
      <line x1="180" y1="140" x2="180" y2="168" stroke="var(--border-muted)" stroke-width="1.5" marker-end="url(#arrow)"/>

      <!-- Logistics -->
      <rect x="110" y="170" width="140" height="36" rx="8" fill="rgba(245,158,11,0.1)" stroke="#f59e0b" stroke-width="1.5"/>
      <text x="180" y="186" text-anchor="middle" font-size="9" fill="#f59e0b" font-family="Inter,sans-serif" font-weight="700">LOGISTICS MODULE</text>
      <text x="180" y="199" text-anchor="middle" font-size="7.5" fill="var(--text-muted)" font-family="Inter,sans-serif">Volunteer Routing + Pipeline</text>

      <!-- Arrow: API -> Impact -->
      <line x1="130" y1="100" x2="95" y2="30" stroke="var(--border-muted)" stroke-width="1" stroke-dasharray="3 2" marker-end="url(#arrow)"/>

      <!-- Impact -->
      <rect x="20" y="10" width="80" height="36" rx="8" fill="rgba(99,102,241,0.1)" stroke="#6366f1" stroke-width="1.5"/>
      <text x="60" y="26" text-anchor="middle" font-size="9" fill="#6366f1" font-family="Inter,sans-serif" font-weight="700">IMPACT</text>
      <text x="60" y="39" text-anchor="middle" font-size="7.5" fill="var(--text-muted)" font-family="Inter,sans-serif">Charts + KPIs</text>

      <!-- Flask backend note -->
      <rect x="260" y="10" width="90" height="36" rx="8" fill="var(--bg-elevated)" stroke="var(--border-subtle)" stroke-width="1" stroke-dasharray="4 2"/>
      <text x="305" y="26" text-anchor="middle" font-size="8.5" fill="var(--text-muted)" font-family="Inter,sans-serif" font-weight="600">Flask Backend</text>
      <text x="305" y="39" text-anchor="middle" font-size="7" fill="var(--text-muted)" font-family="Inter,sans-serif">(Optional REST API)</text>
    </svg>
  `;
}

// ─── Workflow SVG ──────────────────────────────────────────────────
function renderWorkflowSVG() {
  const steps = [
    { label: 'Donor Lists\nSurplus Food',  color: 'var(--accent)',  x: 30 },
    { label: 'Quality\nSign-Off',           color: '#f59e0b',        x: 110 },
    { label: 'AI Proximity\nMatching',     color: '#6366f1',        x: 190 },
    { label: 'Recipient\nClaims Item',     color: '#3b82f6',        x: 270 },
    { label: 'Volunteer\nDelivers',        color: 'var(--accent)',  x: 350 },
    { label: 'Impact\nLogged',             color: '#f59e0b',        x: 430 },
  ];

  return `
    <div style="overflow-x:auto;padding-bottom:4px">
      <svg viewBox="0 0 500 80" xmlns="http://www.w3.org/2000/svg" style="min-width:460px;height:80px;display:block">
        ${steps.map((s, i) => `
          <circle cx="${s.x}" cy="30" r="12" fill="${s.color}" opacity="0.85"/>
          <text x="${s.x}" y="52" text-anchor="middle" font-size="7.5" fill="var(--text-secondary)" font-family="Inter,sans-serif">${s.label.split('\n')[0]}</text>
          <text x="${s.x}" y="63" text-anchor="middle" font-size="7.5" fill="var(--text-secondary)" font-family="Inter,sans-serif">${s.label.split('\n')[1] || ''}</text>
          ${i < steps.length - 1 ? `<line x1="${s.x + 12}" y1="30" x2="${steps[i+1].x - 12}" y2="30" stroke="var(--border-muted)" stroke-width="1.5" stroke-dasharray="4 3"/>` : ''}
        `).join('')}
      </svg>
    </div>
  `;
}
