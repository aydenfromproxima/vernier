from flask import Flask, request, jsonify
from flask_cors import CORS
import os
import cv2
from measurement.reference import ReferenceMeasurement
from measurement.imu import IMUMeasurement

app = Flask(__name__)
CORS(app)  # Allow frontend to call this API

# Create uploads folder if it doesn't exist
os.makedirs('uploads', exist_ok=True)

@app.route('/', methods=['GET'])
def home():
    return jsonify({
        "project": "Vernier",
        "status": "running",
        "version": "1.0",
        "modes": ["reference", "imu_beta"]
    })

@app.route('/measure', methods=['POST'])
def measure():
    if 'image' not in request.files:
        return jsonify({"error": "No image file provided"}), 400

    file = request.files['image']
    mode = request.form.get('mode', 'reference')
    ref_w = request.form.get('reference_width_cm', None)
    ref_h = request.form.get('reference_height_cm', None)
    object_desc = request.form.get('object_description', '')

    image_path = os.path.join('uploads', file.filename)
    file.save(image_path)

    if mode == 'reference':
        kwargs = {}
        if ref_w:
            try: kwargs['reference_width_cm'] = float(ref_w)
            except ValueError: pass
        if ref_h:
            try: kwargs['reference_height_cm'] = float(ref_h)
            except ValueError: pass
        result = ReferenceMeasurement(**kwargs).measure(image_path)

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

    try: os.remove(image_path)
    except Exception: pass

    return jsonify(result)

# @app.route('/measure', methods=['POST'])
# def measure():
#     if 'image' not in request.files:
#         return jsonify({"error": "No image file provided"}), 400

#     file = request.files['image']
#     mode = request.form.get('mode', 'reference')
#     ref_width = request.form.get('reference_width_cm', None)
#     object_desc = request.form.get('object_description', '')

#     image_path = os.path.join('uploads', file.filename)
#     file.save(image_path)

#     if mode == 'reference':
#         kwargs = {}
#         if ref_width:
#             try:
#                 kwargs['reference_width_cm'] = float(ref_width)
#             except ValueError:
#                 pass
#         result = ReferenceMeasurement(**kwargs).measure(image_path)

#     elif mode == 'no_reference':
#         # Beta — IMU path in development
#         result = {
#             "error": "No-Reference mode is in beta and under development. "
#                      "Please use Reference mode for accurate measurements.",
#             "mode": "no_reference_beta",
#             "confidence": 0.0,
#         }

#     else:
#         result = {"error": f"Unknown mode: {mode}"}

#     if object_desc:
#         result['description'] = object_desc

#     try:
#         os.remove(image_path)
#     except Exception:
#         pass

#     return jsonify(result)

@app.route('/health', methods=['GET'])
def health():
    return jsonify({"status": "ok"})

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)