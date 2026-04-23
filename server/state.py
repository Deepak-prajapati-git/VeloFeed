"""
VeloFeed — server/state.py
In-memory data store with seed data.
"""
from datetime import datetime, timezone, timedelta
import uuid

# ── Helpers ──────────────────────────────────────────────────────────
def now_plus(hours: float = 0) -> str:
    return (datetime.now(timezone.utc) + timedelta(hours=hours)).isoformat()

def now_minus(minutes: float = 0) -> str:
    return (datetime.now(timezone.utc) - timedelta(minutes=minutes)).isoformat()


# ── Seed data ─────────────────────────────────────────────────────────
DONATIONS: list[dict] = [
    {
        "id": "don-001",
        "title": "Cooked Rice & Dal",
        "category": "Cooked Meals",
        "quantity": 12, "unit": "kg",
        "donor": "Sunrise Community Kitchen", "donor_rating": 4.8,
        "lat": 12.9800, "lon": 77.5900, "address": "Indiranagar, Bengaluru",
        "freshness": now_plus(3), "status": "available", "urgent": False,
        "quality_signed": True, "notes": "No allergens. Freshly prepared.",
        "created_at": now_minus(30),
    },
    {
        "id": "don-002",
        "title": "Assorted Bread & Pastries",
        "category": "Bakery",
        "quantity": 8, "unit": "kg",
        "donor": "Levain Bakehouse", "donor_rating": 4.6,
        "lat": 12.9650, "lon": 77.6050, "address": "Koramangala, Bengaluru",
        "freshness": now_plus(5), "status": "available", "urgent": False,
        "quality_signed": True, "notes": "Mixed loaves and croissants.",
        "created_at": now_minus(55),
    },
    {
        "id": "don-003",
        "title": "Fresh Vegetables Pack",
        "category": "Produce",
        "quantity": 20, "unit": "kg",
        "donor": "Green Valley Farms", "donor_rating": 4.9,
        "lat": 12.9900, "lon": 77.6200, "address": "Whitefield, Bengaluru",
        "freshness": now_plus(24), "status": "reserved", "urgent": False,
        "quality_signed": True, "notes": "Carrots, spinach, tomatoes. Organic.",
        "created_at": now_minus(90),
    },
    {
        "id": "don-004",
        "title": "Dairy & Paneer",
        "category": "Dairy",
        "quantity": 5, "unit": "kg",
        "donor": "Amul Franchise — MG Road", "donor_rating": 4.4,
        "lat": 12.9720, "lon": 77.6100, "address": "MG Road, Bengaluru",
        "freshness": now_plus(1.5), "status": "available", "urgent": True,
        "quality_signed": True, "notes": "Expires in under 2 hours.",
        "created_at": now_minus(10),
    },
    {
        "id": "don-005",
        "title": "Wedding Catering Surplus",
        "category": "Cooked Meals",
        "quantity": 35, "unit": "kg",
        "donor": "Royal Palace Caterers", "donor_rating": 4.7,
        "lat": 12.9580, "lon": 77.5780, "address": "Jayanagar, Bengaluru",
        "freshness": now_plus(4), "status": "available", "urgent": False,
        "quality_signed": True, "notes": "Biryani, paneer masala, desserts.",
        "created_at": now_minus(15),
    },
]

VOLUNTEERS: list[dict] = [
    {"id": "vol-001", "name": "Arjun Mehta",  "vehicle": "Two-Wheeler", "zone": "North Bengaluru", "available": True,  "deliveries": 47, "joined_at": "2024-02-10"},
    {"id": "vol-002", "name": "Priya Nair",   "vehicle": "Car",         "zone": "South Bengaluru", "available": True,  "deliveries": 83, "joined_at": "2023-11-05"},
    {"id": "vol-003", "name": "Karan Sharma", "vehicle": "Van",         "zone": "East Bengaluru",  "available": False, "deliveries": 31, "joined_at": "2024-06-21"},
    {"id": "vol-004", "name": "Sneha Iyer",   "vehicle": "Two-Wheeler", "zone": "West Bengaluru",  "available": True,  "deliveries": 19, "joined_at": "2024-09-14"},
    {"id": "vol-005", "name": "Rohit Das",    "vehicle": "Bicycle",     "zone": "Central",         "available": True,  "deliveries": 62, "joined_at": "2023-08-30"},
]

DELIVERIES: list[dict] = [
    {"id": "del-001", "donation_id": "don-003", "volunteer_id": "vol-001",
     "donation_title": "Fresh Vegetables Pack", "status": "en-route",
     "pickup": "Whitefield", "dropoff": "New Hope Orphanage, Indiranagar",
     "assigned_at": now_minus(40)},
    {"id": "del-002", "donation_id": None, "volunteer_id": None,
     "donation_title": "Assorted Bread & Pastries", "status": "unassigned",
     "pickup": "Koramangala", "dropoff": "TBD", "assigned_at": None},
]

METRICS: dict = {
    "waste_kg": 2847,
    "meals_delivered": 7118,
    "active_donors": 134,
    "active_recipients": 89,
    "volunteer_hours": 1423,
    "co2_saved_kg": 4271,
    "weekly_waste":  [220, 310, 280, 405, 390, 470, 520],
    "weekly_meals":  [550, 775, 700, 1012, 975, 1175, 1300],
    "categories":    {"Cooked Meals": 42, "Produce": 21, "Bakery": 18, "Dairy": 9, "Non-perishable": 10},
    "monthly_trend": [1200, 1450, 1680, 1920, 2100, 2400, 2600, 2847],
}
