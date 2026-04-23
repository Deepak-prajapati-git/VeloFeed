/**
 * VeloFeed — api.js
 * Central state manager + mock data store.
 * Acts as the in-browser equivalent of the Flask backend.
 */

// ─── State Store ──────────────────────────────────────────────────
const Store = (() => {
  let listeners = {};

  const state = {
    donations: [],
    volunteers: [],
    deliveries: [],
    metrics: {},
    currentUser: { lat: 18.5204, lon: 73.8567, name: 'Guest User', role: 'recipient' } // Pune
  };

  function emit(event, data) {
    (listeners[event] || []).forEach(fn => fn(data));
  }

  return {
    getState: () => state,

    on(event, fn) {
      if (!listeners[event]) listeners[event] = [];
      listeners[event].push(fn);
    },

    off(event, fn) {
      if (listeners[event]) {
        listeners[event] = listeners[event].filter(f => f !== fn);
      }
    },

    updateDonation(id, patch) {
      const idx = state.donations.findIndex(d => d.id === id);
      if (idx > -1) {
        state.donations[idx] = { ...state.donations[idx], ...patch };
        emit('donationsChanged', state.donations);
        emit('metricsChanged', state.metrics);
      }
    },

    removeDonation(id) {
      const idx = state.donations.findIndex(d => d.id === id);
      if (idx > -1) {
        const donation = state.donations[idx];
        state.donations.splice(idx, 1);
        state.metrics.wasteKg = Math.max(0, (state.metrics.wasteKg || 0) - donation.quantity);
        state.metrics.meals = Math.max(0, (state.metrics.meals || 0) - Math.floor(donation.quantity * 2.5));
        emit('donationsChanged', state.donations);
        emit('metricsChanged', state.metrics);
      }
    },

    addDonation(donation) {
      state.donations.unshift(donation);
      state.metrics.wasteKg = (state.metrics.wasteKg || 0) + donation.quantity;
      state.metrics.meals   = (state.metrics.meals   || 0) + Math.floor(donation.quantity * 2.5);
      emit('donationsChanged', state.donations);
      emit('metricsChanged', state.metrics);
    },

    addVolunteer(vol) {
      state.volunteers.push(vol);
      emit('volunteersChanged', state.volunteers);
    },

    updateDelivery(id, patch) {
      const idx = state.deliveries.findIndex(d => d.id === id);
      if (idx > -1) {
        state.deliveries[idx] = { ...state.deliveries[idx], ...patch };
        emit('deliveriesChanged', state.deliveries);
      }
    },
  };
})();

// ─── Haversine Proximity (mirroring Python backend) ───────────────
function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) *
    Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function rankDonations(userLat, userLon, donations, radiusKm = 25) {
  return donations
    .map(d => ({
      ...d,
      distanceKm: parseFloat(haversine(userLat, userLon, d.lat, d.lon).toFixed(2))
    }))
    .filter(d => d.distanceKm <= radiusKm)
    .sort((a, b) => a.distanceKm - b.distanceKm);
}

// ─── Seed Data ─────────────────────────────────────────────────────
function seedData() {
  const s = Store.getState();

  // IMPORTANT: mutate in-place (splice + push) so that the closed `state`
  // reference in Store stays in sync with addDonation / getDonations.
  const seedDonations = [
    {
      id: 'don-001', title: 'Cooked Rice & Dal',
      category: 'Cooked Meals', quantity: 12, unit: 'kg',
      donor: 'Sunrise Community Kitchen', donorRating: 4.8,
      lat: 18.5204, lon: 73.8567, address: 'Shivajinagar, Pune',
      freshness: new Date(Date.now() + 3 * 3600000).toISOString(),
      status: 'available', urgent: false, qualitySigned: true,
      notes: 'No allergens. Freshly prepared this morning.',
      createdAt: new Date(Date.now() - 30 * 60000).toISOString()
    },
    {
      id: 'don-002', title: 'Assorted Bread & Pastries',
      category: 'Bakery', quantity: 8, unit: 'kg',
      donor: 'Levain Bakehouse', donorRating: 4.6,
      lat: 18.5590, lon: 73.7868, address: 'Baner, Pune',
      freshness: new Date(Date.now() + 5 * 3600000).toISOString(),
      status: 'available', urgent: false, qualitySigned: true,
      notes: 'Mixed loaves and croissants. Best before 8 PM.',
      createdAt: new Date(Date.now() - 55 * 60000).toISOString()
    },
    {
      id: 'don-003', title: 'Fresh Vegetables Pack',
      category: 'Produce', quantity: 20, unit: 'kg',
      donor: 'Green Valley Farms', donorRating: 4.9,
      lat: 18.7278, lon: 73.6558, address: 'Talegaon Dabhade',
      freshness: new Date(Date.now() + 24 * 3600000).toISOString(),
      status: 'reserved', urgent: false, qualitySigned: true,
      notes: 'Carrots, spinach, tomatoes, and beans. Organic.',
      createdAt: new Date(Date.now() - 90 * 60000).toISOString()
    },
    {
      id: 'don-004', title: 'Dairy & Paneer',
      category: 'Dairy', quantity: 5, unit: 'kg',
      donor: 'Amul Franchise', donorRating: 4.4,
      lat: 18.5089, lon: 73.8156, address: 'Kothrud, Pune',
      freshness: new Date(Date.now() + 1.5 * 3600000).toISOString(),
      status: 'available', urgent: true, qualitySigned: true,
      notes: 'Expires in under 2 hours. Urgent pickup needed.',
      createdAt: new Date(Date.now() - 10 * 60000).toISOString()
    },
    {
      id: 'don-005', title: 'Wedding Catering Surplus',
      category: 'Cooked Meals', quantity: 35, unit: 'kg',
      donor: 'Royal Palace Caterers', donorRating: 4.7,
      lat: 18.5993, lon: 73.7625, address: 'Hinjawadi, Pune',
      freshness: new Date(Date.now() + 4 * 3600000).toISOString(),
      status: 'available', urgent: false, qualitySigned: true,
      notes: 'Biryani, paneer butter masala, desserts.',
      createdAt: new Date(Date.now() - 15 * 60000).toISOString()
    },
    {
      id: 'don-006', title: 'Canned Goods & Dry Rations',
      category: 'Non-perishable', quantity: 15, unit: 'kg',
      donor: 'FoodBank Hub', donorRating: 5.0,
      lat: 18.6298, lon: 73.7997, address: 'Pimpri-Chinchwad',
      freshness: new Date(Date.now() + 30 * 24 * 3600000).toISOString(),
      status: 'collected', urgent: false, qualitySigned: true,
      notes: 'Lentils, chickpeas, rice packets. Long shelf life.',
      createdAt: new Date(Date.now() - 4 * 3600000).toISOString()
    },
  ];
  s.donations.splice(0, s.donations.length, ...seedDonations);

  const seedVolunteers = [
    { id: 'vol-001', name: 'Arjun Mehta',   vehicle: 'Two-Wheeler', zone: 'North Pune', available: true,  deliveries: 47, joinedAt: '2024-02-10' },
    { id: 'vol-002', name: 'Priya Nair',    vehicle: 'Car',         zone: 'South Pune', available: true,  deliveries: 83, joinedAt: '2023-11-05' },
    { id: 'vol-003', name: 'Karan Sharma',  vehicle: 'Van',         zone: 'Talegaon Area', available: false, deliveries: 31, joinedAt: '2024-06-21' },
    { id: 'vol-004', name: 'Sneha Iyer',    vehicle: 'Two-Wheeler', zone: 'West Pune',  available: true,  deliveries: 19, joinedAt: '2024-09-14' },
    { id: 'vol-005', name: 'Rohit Das',     vehicle: 'Bicycle',     zone: 'Central Pune', available: true,  deliveries: 62, joinedAt: '2023-08-30' },
  ];
  s.volunteers.splice(0, s.volunteers.length, ...seedVolunteers);

  const seedDeliveries = [
    { id: 'del-001', donationId: 'don-006', volunteerId: 'vol-002', donationTitle: 'Canned Goods & Dry Rations',  status: 'delivered',   pickup: 'HSR Layout', dropoff: 'Shanthi Shelter, Koramangala', assignedAt: new Date(Date.now() - 2 * 3600000).toISOString() },
    { id: 'del-002', donationId: 'don-003', volunteerId: 'vol-001', donationTitle: 'Fresh Vegetables Pack',       status: 'en-route',    pickup: 'Whitefield',  dropoff: 'New Hope Orphanage, Indiranagar',  assignedAt: new Date(Date.now() - 40 * 60000).toISOString() },
    { id: 'del-003', donationId: null,      volunteerId: null,       donationTitle: 'Assorted Bread & Pastries',  status: 'unassigned',  pickup: 'Koramangala', dropoff: 'TBD',                              assignedAt: null },
  ];
  s.deliveries.splice(0, s.deliveries.length, ...seedDeliveries);

  Object.assign(s.metrics, {
    wasteKg:          2847,
    mealsDelivered:   7118,
    activeDonors:     134,
    activeRecipients: 89,
    volunteerHours:   1423,
    co2Saved:         4271,
    weeklyWaste:      [220, 310, 280, 405, 390, 470, 520],
    weeklyMeals:      [550, 775, 700, 1012, 975, 1175, 1300],
    categories:       { 'Cooked Meals': 42, 'Produce': 21, 'Bakery': 18, 'Dairy': 9, 'Non-perishable': 10 },
    monthlyTrend:     [1200, 1450, 1680, 1920, 2100, 2400, 2600, 2847],
  });
}

// ─── API Surface (async wrappers matching Flask REST endpoints) ───
const BASE_URL = 'http://localhost:5000/api';

const API = {
  async getDonations(lat, lon, radius = 25) {
    const s = Store.getState();
    const l = lat ?? s.currentUser.lat;
    const o = lon ?? s.currentUser.lon;
    const res = await fetch(`${BASE_URL}/donations?lat=${l}&lon=${o}&radius=${radius}`);
    const data = await res.json();
    return data.data || [];
  },

  async createDonation(data) {
    const res = await fetch(`${BASE_URL}/donations`, {
      method: 'POST',
      body: JSON.stringify(data),
      headers: { 'Content-Type': 'application/json' }
    });
    const result = await res.json();
    // Trigger UI refresh by manually emitting
    Store.addDonation(result.data); // this updates local state and triggers listeners
    return result.data;
  },

  async deleteDonation(id) {
    const res = await fetch(`${BASE_URL}/donations/${id}`, {
      method: 'DELETE'
    });
    const result = await res.json();
    Store.removeDonation(id); // update local state
    return result;
  },

  async claimDonation(id) {
    const res = await fetch(`${BASE_URL}/donations/${id}/claim`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' }
    });
    const result = await res.json();
    Store.updateDonation(id, { status: 'reserved' }); // Optimistic local update
    return result;
  },

  async getVolunteers() {
    const res = await fetch(`${BASE_URL}/volunteers`);
    const data = await res.json();
    return data.data || [];
  },

  async registerVolunteer(data) {
    const res = await fetch(`${BASE_URL}/volunteers`, {
      method: 'POST',
      body: JSON.stringify(data),
      headers: { 'Content-Type': 'application/json' }
    });
    const result = await res.json();
    Store.addVolunteer(result.data);
    return result.data;
  },

  async getDeliveries() {
    const res = await fetch(`${BASE_URL}/deliveries`);
    const data = await res.json();
    return data.data || [];
  },

  async updateDeliveryStatus(id, status) {
    const res = await fetch(`${BASE_URL}/deliveries/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
      headers: { 'Content-Type': 'application/json' }
    });
    const result = await res.json();
    Store.updateDelivery(id, { status });
    return result.data;
  },

  async getMetrics() {
    const res = await fetch(`${BASE_URL}/metrics`);
    const data = await res.json();
    return data.data || {};
  },
};

export { Store, API, haversine, rankDonations };
