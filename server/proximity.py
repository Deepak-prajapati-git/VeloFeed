"""
VeloFeed — server/proximity.py
Haversine-based proximity ranking algorithm.
"""
from math import radians, sin, cos, sqrt, atan2
from typing import List, Dict, Any


def haversine(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """
    Compute great-circle distance between two GPS coordinates.

    Args:
        lat1, lon1: Origin latitude/longitude (decimal degrees)
        lat2, lon2: Destination latitude/longitude (decimal degrees)

    Returns:
        Distance in kilometres (float)
    """
    R = 6371.0  # Earth's mean radius in km

    dlat = radians(lat2 - lat1)
    dlon = radians(lon2 - lon1)

    a = (
        sin(dlat / 2) ** 2
        + cos(radians(lat1)) * cos(radians(lat2)) * sin(dlon / 2) ** 2
    )
    c = 2 * atan2(sqrt(a), sqrt(1 - a))
    return R * c


def freshness_score(freshness_iso: str) -> float:
    """
    Returns a 0-1 score based on time remaining until expiry.
    Items expiring within 2 hours receive a 0.3 urgency boost.
    """
    from datetime import datetime, timezone

    try:
        expiry = datetime.fromisoformat(freshness_iso.replace("Z", "+00:00"))
        now = datetime.now(timezone.utc)
        ms_left = (expiry - now).total_seconds() * 1000
        if ms_left <= 0:
            return 0.0
        # Urgency boost
        boost = 0.3 if ms_left < 2 * 3_600_000 else 0.0
        score = min(1.0, ms_left / (8 * 3_600_000))
        return round(score + boost, 3)
    except Exception:
        return 0.5


def rank_donations(
    user_lat: float,
    user_lon: float,
    donations: List[Dict[str, Any]],
    radius_km: float = 25.0,
) -> List[Dict[str, Any]]:
    """
    Filter and rank donations by proximity to the user.

    Args:
        user_lat:   Recipient latitude
        user_lon:   Recipient longitude
        donations:  List of donation dicts (must include 'lat', 'lon', 'freshness')
        radius_km:  Maximum search radius in km

    Returns:
        Sorted list of donations within radius, enriched with 'distance_km'
        and 'proximity_score' fields.
    """
    results = []
    for d in donations:
        dist = haversine(user_lat, user_lon, d["lat"], d["lon"])
        if dist <= radius_km and d.get("status") != "collected":
            proximity_score = 1 - (dist / radius_km)  # 0-1, higher = closer
            fresh_score = freshness_score(d.get("freshness", ""))
            combined_score = (0.6 * proximity_score) + (0.4 * fresh_score)
            results.append(
                {
                    **d,
                    "distance_km": round(dist, 2),
                    "proximity_score": round(proximity_score, 3),
                    "freshness_score": fresh_score,
                    "combined_score": round(combined_score, 3),
                }
            )

    # Primary sort: combined score descending (closest + freshest wins)
    results.sort(key=lambda x: x["combined_score"], reverse=True)
    return results


# ── Quick self-test ───────────────────────────────────────────────
if __name__ == "__main__":
    sample_donations = [
        {"id": "d1", "lat": 12.9800, "lon": 77.5900, "status": "available", "freshness": "2026-04-21T08:00:00Z"},
        {"id": "d2", "lat": 12.9650, "lon": 77.6050, "status": "available", "freshness": "2026-04-21T14:00:00Z"},
        {"id": "d3", "lat": 13.1000, "lon": 77.7200, "status": "available", "freshness": "2026-04-21T22:00:00Z"},
    ]
    user_lat, user_lon = 12.9716, 77.5946
    ranked = rank_donations(user_lat, user_lon, sample_donations, radius_km=25)
    print("Ranked donations:")
    for r in ranked:
        print(f"  {r['id']} — {r['distance_km']} km — score: {r['combined_score']}")
