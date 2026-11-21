from flask import Flask, request, jsonify
from flask_cors import CORS
import base64
import io
import uuid
import cv2
import numpy as np
from PIL import Image
from ultralytics import YOLO, FastSAM
from dotenv import load_dotenv



from measurement.reference import ReferenceMeasurement
from measurement.imu import IMUMeasurement
from db import log_measurement, save_ground_truth, get_accuracy_stats, get_recent_measurements

from measurement.depth_3d import Depth3DEstimator

PIPELINE_VERSION = "v2.1-fastsam-3d"
depth_estimator = Depth3DEstimator()

load_dotenv()

PIPELINE_VERSION = "v2.0-fastsam"

# 1. FastSAM-s for class-agnostic object & reference segmentation (~23 MB, auto-downloads)
fastsam_model = FastSAM('FastSAM-s.pt')

# 2. YOLO11-seg for object classification labels (/classify)
yolo_model = YOLO('yolo11s-seg.pt')

PENDING_LABELS = []

app = Flask(__name__)
CORS(app)


@app.route('/', methods=['GET'])
def home():
    return jsonify({
        "project": "Vernier",
        "status": "running",
        "version": PIPELINE_VERSION,
        "modes": ["reference", "imu_beta"],
    })


@app.route('/measure', methods=['POST'])
def measure():
    if 'image' not in request.files:
        return jsonify({"error": "No image file provided"}), 400

    file = request.files['image']
    mode = request.form.get('mode', 'reference')
    ref_w = request.form.get('reference_width_cm')
    ref_h = request.form.get('reference_height_cm')
    object_desc = request.form.get('object_description', '')

    swap_ref = request.form.get('swap_ref', 'false').lower() == 'true'

    file_bytes = np.frombuffer(file.read(), np.uint8)
    image = cv2.imdecode(file_bytes, cv2.IMREAD_COLOR)
    if image is None:
        return jsonify({"error": "Invalid or unreadable image file"}), 400

    parsed_ref_w = 8.56
    parsed_ref_h = 5.398

    if mode == 'reference':
        kwargs = {}
        if ref_w:
            try:
                parsed_ref_w = float(ref_w)
                kwargs['reference_width_cm'] = parsed_ref_w
            except ValueError:
                pass
        if ref_h:
            try:
                parsed_ref_h = float(ref_h)
                kwargs['reference_height_cm'] = parsed_ref_h
            except ValueError:
                pass
        result = ReferenceMeasurement(**kwargs).measure_array(
            image,
            fastsam_model=fastsam_model,
            depth_estimator=depth_estimator,
            swap_ref=swap_ref,
        )

    elif mode == 'no_reference':
        result = {
            "error": "No-Reference mode is in beta. Use Reference mode for accurate results.",
            "mode": "no_reference_beta",
            "confidence": 0.0,
        }
    else:
        result = {"error": f"Unknown mode: {mode}"}

    if object_desc:
        result['description'] = object_desc

    try:
        measurement_id = log_measurement(
            result=result,
            ref_w=parsed_ref_w,
            ref_h=parsed_ref_h,
            pipeline_version=PIPELINE_VERSION,
        )
        result['measurement_id'] = measurement_id
    except Exception as e:
        print(f"[DB Warning] Could not log measurement: {e}")

    return jsonify(result)


@app.route('/feedback', methods=['POST'])
def submit_feedback():
    data = request.get_json(silent=True) or {}
    measurement_id = data.get('measurement_id')
    actual_w = data.get('actual_width_cm')
    actual_h = data.get('actual_height_cm')

    if not measurement_id or actual_w is None or actual_h is None:
        return jsonify({"error": "measurement_id, actual_width_cm, and actual_height_cm are required"}), 400

    try:
        accuracy = save_ground_truth(measurement_id, float(actual_w), float(actual_h))
        if accuracy is None:
            return jsonify({"error": "Measurement not found or had no predicted dimensions"}), 404
        return jsonify({
            "status": "saved",
            "measurement_id": measurement_id,
            "accuracy_pct": accuracy,
        })
    except Exception as e:
        return jsonify({"error": f"Failed to save feedback: {str(e)}"}), 500


@app.route('/stats', methods=['GET'])
def accuracy_stats():
    try:
        stats = get_accuracy_stats()
        return jsonify({"status": "ok", "stats": stats})
    except Exception as e:
        return jsonify({"error": f"Could not fetch stats: {str(e)}"}), 500

@app.route('/history', methods=['GET'])
def measurement_history():
    try:
        limit = int(request.args.get('limit', 30))
        records = get_recent_measurements(limit=min(limit, 100))
        return jsonify({"status": "ok", "history": records})
    except Exception as e:
        return jsonify({"error": f"Could not fetch history: {str(e)}"}), 500

@app.route('/classify', methods=['POST'])
def classify_image():
    data = request.get_json(silent=True) or {}
    image_data = data.get('image')

    if not image_data:
        return jsonify({"error": "No image provided"}), 400

    try:
        if ',' in image_data:
            image_data = image_data.split(',', 1)[1]
        img_bytes = base64.b64decode(image_data)
        img = Image.open(io.BytesIO(img_bytes)).convert('RGB')
        img_np = np.array(img)
    except Exception as e:
        return jsonify({"error": f"Invalid image format: {str(e)}"}), 400

    results = yolo_model(img_np, verbose=False)

    detections = []
    pending = False

    for result in results:
        for box in result.boxes:
            conf = float(box.conf[0])
            cls_id = int(box.cls[0])
            class_name = yolo_model.names[cls_id]

            detections.append({
                "class_name": class_name,
                "confidence": round(conf, 3),
                "bbox": box.xyxy[0].tolist(),
            })

            if conf < 0.40:
                pending = True
                PENDING_LABELS.append({
                    "id": str(uuid.uuid4()),
                    "class_name": class_name,
                    "confidence": round(conf, 3),
                })

    detections.sort(key=lambda x: x['confidence'], reverse=True)

    return jsonify({
        "status": "success",
        "detections": detections[:3],
        "requires_review": pending,
    })


@app.route('/health', methods=['GET'])
def health():
    return jsonify({"status": "ok"})


if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)