import os
from datetime import datetime, timezone
from pymongo import MongoClient
from bson import ObjectId

MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017/")
DB_NAME = os.getenv("MONGO_DB", "vernier")

client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=3000)
db = client[DB_NAME]
measurements_col = db["measurements"]


def log_measurement(result: dict, ref_w: float, ref_h: float, pipeline_version: str = "v1.2-homography"):
    """Save a measurement run to MongoDB and return its string ID."""
    doc = {
        "timestamp": datetime.now(timezone.utc),
        "pipeline_version": pipeline_version,
        "mode": result.get("mode", "reference"),
        "reference_cm": {"width": ref_w, "height": ref_h},
        "predicted_cm": {
            "width": result.get("width_cm"),
            "height": result.get("height_cm"),
        },
        "confidence": result.get("confidence", 0.0),
        "perspective_corrected": result.get("perspective_corrected", False),
        "pixels_per_metric": result.get("pixels_per_metric"),
        "description": result.get("description", ""),
        "error": result.get("error"),
        # Filled later via /feedback when you enter the real ruler size
        "ground_truth_cm": None,
        "accuracy_pct": None,
    }
    inserted = measurements_col.insert_one(doc)
    return str(inserted.inserted_id)


def save_ground_truth(measurement_id: str, actual_w: float, actual_h: float):
    """Attach actual ruler dimensions and compute accuracy % (0-100)."""
    doc = measurements_col.find_one({"_id": ObjectId(measurement_id)})
    if not doc or not doc.get("predicted_cm", {}).get("width"):
        return None

    pred_w = doc["predicted_cm"]["width"]
    pred_h = doc["predicted_cm"]["height"]

    # Match longer side to longer side, shorter to shorter
    p_long, p_short = max(pred_w, pred_h), min(pred_w, pred_h)
    a_long, a_short = max(actual_w, actual_h), min(actual_w, actual_h)

    err_long = abs(p_long - a_long) / a_long
    err_short = abs(p_short - a_short) / a_short
    accuracy = round(max(0.0, (1.0 - (err_long + err_short) / 2.0) * 100.0), 2)

    measurements_col.update_one(
        {"_id": ObjectId(measurement_id)},
        {"$set": {
            "ground_truth_cm": {"width": actual_w, "height": actual_h},
            "accuracy_pct": accuracy,
        }},
    )
    return accuracy


def get_accuracy_stats():
    """Return average accuracy grouped by pipeline_version so you can track upgrades."""
    pipeline = [
        {"$match": {"accuracy_pct": {"$ne": None}}},
        {"$group": {
            "_id": "$pipeline_version",
            "avg_accuracy_pct": {"$avg": "$accuracy_pct"},
            "samples": {"$sum": 1},
        }},
        {"$sort": {"_id": 1}},
    ]
    return list(measurements_col.aggregate(pipeline))

def get_recent_measurements(limit: int = 30):
    """Return the most recent measurements for the History table."""
    cursor = measurements_col.find(
        {},
        {
            "timestamp": 1,
            "pipeline_version": 1,
            "predicted_cm": 1,
            "ground_truth_cm": 1,
            "accuracy_pct": 1,
            "confidence": 1,
            "perspective_corrected": 1,
            "description": 1,
            "error": 1,
        },
    ).sort("timestamp", -1).limit(limit)

    records = []
    for doc in cursor:
        doc["_id"] = str(doc["_id"])
        if doc.get("timestamp"):
            doc["timestamp"] = doc["timestamp"].isoformat()
        records.append(doc)
    return records