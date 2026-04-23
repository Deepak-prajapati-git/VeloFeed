"""
VeloFeed — server/app.py
Flask REST API backend.
Run: python app.py  (or: flask run)
"""
import uuid
from datetime import datetime, timezone
from flask import Flask, jsonify, request, abort
from flask_cors import CORS

from state import DONATIONS, VOLUNTEERS, DELIVERIES, METRICS
from proximity import rank_donations

app = Flask(__name__)
CORS(app)  # Allow requests from GitHub Pages / local dev


# ─── Helper ──────────────────────────────────────────────────────────
def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def find_or_404(collection: list, id: str):
    item = next((i for i in collection if i["id"] == id), None)
    if not item:
        abort(404, description=f"ID '{id}' not found.")
    return item


# ─── Donations ────────────────────────────────────────────────────────
@app.get("/api/donations")
def get_donations():
    """
    Returns proximity-sorted donations.
    Query params: lat, lon (required), radius (default 25)
    """
    try:
        lat    = float(request.args.get("lat", 12.9716))
        lon    = float(request.args.get("lon", 77.5946))
        radius = float(request.args.get("radius", 25))
    except (TypeError, ValueError):
        abort(400, description="lat, lon, and radius must be numeric.")

    ranked = rank_donations(lat, lon, DONATIONS, radius_km=radius)
    return jsonify({"data": ranked, "count": len(ranked), "radius_km": radius})


@app.post("/api/donations")
def create_donation():
    """Create a new donation listing."""
    body = request.get_json(force=True)
    if not body.get("title") or not body.get("category"):
        abort(400, description="title and category are required.")

    donation = {
        "id":            "don-" + str(uuid.uuid4())[:8],
        "title":         body["title"],
        "category":      body["category"],
        "quantity":      float(body.get("quantity", 0)),
        "unit":          body.get("unit", "kg"),
        "donor":         body.get("donor", "Anonymous"),
        "donor_rating":  float(body.get("donor_rating", 4.5)),
        "lat":           float(body.get("lat", 12.9716)),
        "lon":           float(body.get("lon", 77.5946)),
        "address":       body.get("address", ""),
        "freshness":     body.get("freshness", now_iso()),
        "status":        "available",
        "urgent":        False,
        "quality_signed":bool(body.get("quality_signed", False)),
        "notes":         body.get("notes", ""),
        "photo":         body.get("photo", None),
        "created_at":    now_iso(),
    }
    DONATIONS.insert(0, donation)

    # Update metrics
    METRICS["waste_kg"]       += donation["quantity"]
    METRICS["meals_delivered"] += int(donation["quantity"] * 2.5)

    return jsonify({"data": donation}), 201


@app.delete("/api/donations/<string:donation_id>")
def delete_donation(donation_id: str):
    """Donor deletes their donation listing."""
    donation = find_or_404(DONATIONS, donation_id)
    DONATIONS.remove(donation)
    
    # Update metrics back (approximate reversal)
    METRICS["waste_kg"] -= donation["quantity"]
    METRICS["meals_delivered"] -= int(donation["quantity"] * 2.5)

    return jsonify({"ok": True}), 200


@app.patch("/api/donations/<string:donation_id>/claim")
def claim_donation(donation_id: str):
    """Recipient claims a donation."""
    donation = find_or_404(DONATIONS, donation_id)
    if donation["status"] != "available":
        abort(409, description="Donation is not available for claiming.")

    donation["status"] = "reserved"

    # Auto-create delivery
    delivery = {
        "id":             "del-" + str(uuid.uuid4())[:8],
        "donation_id":    donation_id,
        "volunteer_id":   None,
        "donation_title": donation["title"],
        "status":         "unassigned",
        "pickup":         donation["address"],
        "dropoff":        "Recipient location",
        "assigned_at":    None,
    }
    DELIVERIES.append(delivery)

    return jsonify({"data": donation, "delivery": delivery})


# ─── Volunteers ───────────────────────────────────────────────────────
@app.get("/api/volunteers")
def get_volunteers():
    return jsonify({"data": VOLUNTEERS, "count": len(VOLUNTEERS)})


@app.post("/api/volunteers")
def create_volunteer():
    body = request.get_json(force=True)
    if not body.get("name") or not body.get("vehicle"):
        abort(400, description="name and vehicle are required.")

    vol = {
        "id":           "vol-" + str(uuid.uuid4())[:8],
        "name":         body["name"],
        "vehicle":      body["vehicle"],
        "phone":        body.get("phone", ""),
        "zone":         body.get("zone", "General"),
        "availability": body.get("availability", ""),
        "available":    True,
        "deliveries":   0,
        "joined_at":    now_iso().split("T")[0],
    }
    VOLUNTEERS.append(vol)
    return jsonify({"data": vol}), 201


# ─── Deliveries ───────────────────────────────────────────────────────
@app.get("/api/deliveries")
def get_deliveries():
    return jsonify({"data": DELIVERIES, "count": len(DELIVERIES)})


@app.patch("/api/deliveries/<string:delivery_id>/status")
def update_delivery_status(delivery_id: str):
    """Advance delivery through the pipeline."""
    delivery = find_or_404(DELIVERIES, delivery_id)
    body     = request.get_json(force=True)
    new_status = body.get("status")

    valid_statuses = ["unassigned", "assigned", "en-route", "delivered"]
    if new_status not in valid_statuses:
        abort(400, description=f"status must be one of {valid_statuses}")

    delivery["status"] = new_status

    if new_status == "assigned":
        vol_id = body.get("volunteer_id")
        if vol_id:
            delivery["volunteer_id"] = vol_id
            delivery["assigned_at"]  = now_iso()

    if new_status == "delivered":
        # Mark donation as collected
        don = next((d for d in DONATIONS if d["id"] == delivery.get("donation_id")), None)
        if don:
            don["status"] = "collected"
        METRICS["meals_delivered"] += int(delivery.get("quantity", 5) * 2.5)

    return jsonify({"data": delivery})


# ─── Metrics ──────────────────────────────────────────────────────────
@app.get("/api/metrics")
def get_metrics():
    return jsonify({"data": METRICS})


# ─── Health check ─────────────────────────────────────────────────────
@app.get("/api/health")
def health():
    return jsonify({"status": "ok", "timestamp": now_iso()})


# ─── Error handlers ───────────────────────────────────────────────────
@app.errorhandler(400)
@app.errorhandler(404)
@app.errorhandler(409)
def handle_error(e):
    return jsonify({"error": str(e.description)}), e.code


# ─── Entry point ──────────────────────────────────────────────────────
if __name__ == "__main__":
    app.run(debug=True, port=5000)
