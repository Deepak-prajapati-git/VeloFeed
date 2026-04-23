/**
 * VeloFeed — impact.js
 * Impact Dashboard: Chart.js charts, animated counters, metrics.
 */
import { API } from './api.js';

let chartInstances = {};

export function initImpact() {
  renderImpact();
  window.__vf_impact_refresh = reloadCharts;
}

async function renderImpact() {
  const panel = document.getElementById('page-impact');
  if (!panel) return;

  panel.innerHTML = `
    <div class="section-header anim-fade-in">
      <p class="section-eyebrow">Impact Dashboard</p>
      <h2 class="section-title">Measured Impact</h2>
      <p class="section-desc">Real-time metrics quantifying waste diverted, meals delivered, and the environmental footprint of every successful redistribution.</p>
    </div>

    <!-- KPI Stats -->
    <div class="grid-4 mb-8" id="stats-grid">
      ${renderStatSkeletons(6)}
    </div>

    <!-- Charts row 1 -->
    <div class="grid-2 mb-6">
      <div class="chart-card anim-fade-in">
        <p class="chart-card__title">Waste Diverted — Monthly Trend (kg)</p>
        <div class="chart-canvas-wrap" style="height:220px">
          <canvas id="chart-trend"></canvas>
        </div>
      </div>
      <div class="chart-card anim-fade-in anim-delay-2">
        <p class="chart-card__title">Category Distribution</p>
        <div class="chart-canvas-wrap" style="height:220px">
          <canvas id="chart-categories"></canvas>
        </div>
      </div>
    </div>

    <!-- Charts row 2 -->
    <div class="grid-2 mb-8">
      <div class="chart-card anim-fade-in">
        <p class="chart-card__title">Weekly Comparison — Kg vs Meals</p>
        <div class="chart-canvas-wrap" style="height:220px">
          <canvas id="chart-weekly"></canvas>
        </div>
      </div>
      <div class="chart-card anim-fade-in anim-delay-2">
        <p class="chart-card__title">Volunteer Activity — Hours Logged</p>
        <div class="chart-canvas-wrap" style="height:220px">
          <canvas id="chart-volunteers"></canvas>
        </div>
      </div>
    </div>

    <!-- Impact milestones -->
    <div class="card anim-fade-in">
      <div class="card-header">
        <h5 style="margin:0">Impact Milestones</h5>
        <span class="badge badge-available">All time</span>
      </div>
      <div class="card-body">
        <div class="grid-3" id="milestones-grid">
          ${renderMilestones()}
        </div>
      </div>
    </div>
  `;

  const metrics = await API.getMetrics();
  renderKPIs(metrics);
  await loadChartJS();
  renderCharts(metrics);
}

// ─── KPI Cards ──────────────────────────────────────────────────────
function renderStatSkeletons(n) {
  return Array.from({length: n}, () => `
    <div class="stat-card">
      <div class="skeleton" style="height:10px;width:60%;margin-bottom:12px"></div>
      <div class="skeleton" style="height:28px;width:80%"></div>
    </div>
  `).join('');
}

function renderKPIs(m) {
  const stats = [
    { label: 'Waste Diverted',     value: m.wasteKg.toLocaleString(), unit: 'kg',     delta: '+12% this month', icon: wasteIcon() },
    { label: 'Meals Delivered',    value: m.mealsDelivered.toLocaleString(), unit: '',  delta: '+18% this month', icon: mealsIcon() },
    { label: 'Active Donors',      value: m.activeDonors.toString(), unit: '',          delta: '+7 this week',    icon: donorsIcon() },
    { label: 'Active Recipients',  value: m.activeRecipients.toString(), unit: '',      delta: '+4 this week',    icon: recipientsIcon() },
    { label: 'Volunteer Hours',    value: m.volunteerHours.toLocaleString(), unit: 'h', delta: '+220 this month', icon: hoursIcon() },
    { label: 'CO\u2082 Saved',    value: m.co2Saved.toLocaleString(), unit: 'kg',      delta: 'Est. equivalent', icon: co2Icon() },
  ];

  const grid = document.getElementById('stats-grid');
  if (!grid) return;
  grid.innerHTML = stats.map((s, i) => `
    <div class="stat-card anim-fade-in anim-delay-${i + 1}">
      <div class="stat-card__icon">${s.icon}</div>
      <p class="stat-card__label">${s.label}</p>
      <p class="stat-card__value counter-value">
        ${s.value}<span style="font-size:var(--text-lg);font-weight:500;color:var(--text-muted);margin-left:4px">${s.unit}</span>
      </p>
      <p class="stat-card__delta">${s.delta}</p>
    </div>
  `).join('');
}

// ─── Chart.js Loading ──────────────────────────────────────────────
function loadChartJS() {
  return new Promise((resolve) => {
    if (window.Chart) { resolve(); return; }
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/chart.js@4.4.2/dist/chart.umd.min.js';
    script.onload = resolve;
    document.head.appendChild(script);
  });
}

// ─── Chart Rendering ────────────────────────────────────────────────
function getChartDefaults() {
  const isDark = document.documentElement.getAttribute('data-theme') !== 'light';
  return {
    gridColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)',
    textColor: isDark ? '#64748b' : '#94a3b8',
    accent: '#10b981',
    blue:   '#3b82f6',
    amber:  '#f59e0b',
    violet: '#6366f1',
  };
}

function destroyChart(id) {
  if (chartInstances[id]) {
    chartInstances[id].destroy();
    delete chartInstances[id];
  }
}

function renderCharts(m) {
  const d = getChartDefaults();
  Chart.defaults.font.family = "'Inter', sans-serif";
  Chart.defaults.color = d.textColor;

  // ── Trend (line) ───────────────────────────────────────────────
  destroyChart('trend');
  const trendCtx = document.getElementById('chart-trend');
  if (trendCtx) {
    chartInstances.trend = new Chart(trendCtx, {
      type: 'line',
      data: {
        labels: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug'],
        datasets: [{
          label: 'Waste Diverted (kg)',
          data: m.monthlyTrend,
          borderColor: d.accent,
          backgroundColor: 'rgba(16,185,129,0.08)',
          fill: true,
          tension: 0.4,
          pointBackgroundColor: d.accent,
          pointRadius: 4,
          pointHoverRadius: 6,
          borderWidth: 2,
        }],
      },
      options: lineOptions(d),
    });
  }

  // ── Categories (doughnut) ───────────────────────────────────────
  destroyChart('categories');
  const catCtx = document.getElementById('chart-categories');
  if (catCtx) {
    chartInstances.categories = new Chart(catCtx, {
      type: 'doughnut',
      data: {
        labels: Object.keys(m.categories),
        datasets: [{
          data: Object.values(m.categories),
          backgroundColor: ['#fb923c','#3b82f6','#f59e0b','#6366f1','#ef4444'],
          borderColor: 'transparent',
          borderWidth: 0,
          hoverOffset: 8,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '62%',
        plugins: {
          legend: {
            position: 'right',
            labels: { boxWidth: 10, padding: 14, color: d.textColor, font: { size: 11 } },
          },
          tooltip: tooltipStyle(),
        },
        animation: { animateRotate: true, duration: 1000 },
      },
    });
  }

  // ── Weekly bar ──────────────────────────────────────────────────
  destroyChart('weekly');
  const weeklyCtx = document.getElementById('chart-weekly');
  if (weeklyCtx) {
    const labels = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
    chartInstances.weekly = new Chart(weeklyCtx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Kg Diverted',
            data: m.weeklyWaste,
            backgroundColor: 'rgba(16,185,129,0.7)',
            borderRadius: 6,
            borderSkipped: false,
          },
          {
            label: 'Meals Delivered',
            data: m.weeklyMeals.map(v => v / 2.5), // normalise
            backgroundColor: 'rgba(59,130,246,0.6)',
            borderRadius: 6,
            borderSkipped: false,
          },
        ],
      },
      options: barOptions(d),
    });
  }

  // ── Volunteer hours (area line) ─────────────────────────────────
  destroyChart('volunteers');
  const volCtx = document.getElementById('chart-volunteers');
  if (volCtx) {
    chartInstances.volunteers = new Chart(volCtx, {
      type: 'line',
      data: {
        labels: ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],
        datasets: [{
          label: 'Volunteer Hours',
          data: [28, 42, 35, 55, 48, 70, 63],
          borderColor: d.violet,
          backgroundColor: 'rgba(99,102,241,0.08)',
          fill: true,
          tension: 0.4,
          pointBackgroundColor: d.violet,
          pointRadius: 4,
          borderWidth: 2,
        }],
      },
      options: lineOptions(d),
    });
  }
}

function lineOptions(d) {
  return {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { display: false },
      tooltip: tooltipStyle(),
    },
    scales: {
      x: { grid: { color: d.gridColor }, ticks: { font: { size: 11 } } },
      y: { grid: { color: d.gridColor }, ticks: { font: { size: 11 } } },
    },
    animation: { duration: 1000, easing: 'easeInOutQuart' },
  };
}

function barOptions(d) {
  return {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: {
        position: 'top',
        align: 'end',
        labels: { boxWidth: 10, padding: 14, color: d.textColor, font: { size: 11 } },
      },
      tooltip: tooltipStyle(),
    },
    scales: {
      x: { grid: { display: false }, ticks: { font: { size: 11 } } },
      y: { grid: { color: d.gridColor }, ticks: { font: { size: 11 } } },
    },
    animation: { duration: 900 },
  };
}

function tooltipStyle() {
  return {
    backgroundColor: 'var(--bg-elevated)',
    titleColor: 'var(--text-primary)',
    bodyColor: 'var(--text-secondary)',
    borderColor: 'var(--border-muted)',
    borderWidth: 1,
    padding: 10,
    cornerRadius: 8,
  };
}

async function reloadCharts() {
  Object.values(chartInstances).forEach(c => c.destroy());
  chartInstances = {};
  const metrics = await API.getMetrics();
  await loadChartJS();
  renderCharts(metrics);
}

// ─── Milestones ────────────────────────────────────────────────────
function renderMilestones() {
  const items = [
    { label: '5,000th Meal Delivered',  date: 'Mar 2026', desc: 'Milestone reached through 89 weekly donations.' },
    { label: '100 Donors Onboarded',    date: 'Feb 2026', desc: 'Community growth exceeded projections by 34%.' },
    { label: '2 Tonnes Waste Diverted', date: 'Jan 2026', desc: 'First half-year cumulative impact achieved.' },
  ];
  return items.map(m => `
    <div class="info-block" style="margin:0">
      <h4>${m.label}</h4>
      <p class="text-xs text-muted mb-2">${m.date}</p>
      <p>${m.desc}</p>
    </div>
  `).join('');
}

// ─── SVG Icons ──────────────────────────────────────────────────────
const iconProps = `width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"`;
const wasteIcon      = () => `<svg ${iconProps}><path d="M3 6h18M19 6l-1 14H6L5 6"/><path d="M8 6V4h8v2"/></svg>`;
const mealsIcon      = () => `<svg ${iconProps}><path d="M3 11l19-9-9 19-2-8-8-2z"/></svg>`;
const donorsIcon     = () => `<svg ${iconProps}><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`;
const recipientsIcon = () => `<svg ${iconProps}><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>`;
const hoursIcon      = () => `<svg ${iconProps}><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>`;
const co2Icon        = () => `<svg ${iconProps}><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>`;
