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

# @app.route('/measure', methods=['POST'])
# def measure():
#     """
#     Endpoint for measurement.
#     Expected: multipart/form-data with 'image' file.
#     Optional: 'mode' parameter ('reference' or 'imu')
#     """
#     if 'image' not in request.files:
#         return jsonify({"error": "No image file provided"}), 400

#     file = request.files['image']
#     mode = request.form.get('mode', 'reference')

#     # Save the uploaded image temporarily
#     image_path = os.path.join('uploads', file.filename)
#     file.save(image_path)

#     if mode == 'reference':
#         measurer = ReferenceMeasurement()
#         result = measurer.measure(image_path)
#     elif mode == 'imu':
#         measurer = IMUMeasurement()
#         # For now, IMU mode returns a placeholder
#         result = measurer.measure(image_path)
#         # In Phase 2-3, you'll pass imu_data from the request
#     else:
#         result = {"error": f"Unknown mode: {mode}"}

#     # Clean up the uploaded file
#     try:
#         os.remove(image_path)
#     except:
#         pass

#     return jsonify(result)

@app.route('/measure', methods=['POST'])
def measure():
    if 'image' not in request.files:
        return jsonify({"error": "No image file provided"}), 400

    file = request.files['image']
    mode = request.form.get('mode', 'reference')

    # Optional inputs from the frontend
    ref_width = request.form.get('reference_width_cm', None)
    object_desc = request.form.get('object_description', '')

    image_path = os.path.join('uploads', file.filename)
    file.save(image_path)

    if mode == 'reference':
        # Use custom reference width if provided, else default (credit card)
        kwargs = {}
        if ref_width:
            try:
                kwargs['reference_width_cm'] = float(ref_width)
            except ValueError:
                pass
        measurer = ReferenceMeasurement(**kwargs)
        result = measurer.measure(image_path)
    elif mode == 'imu':
        result = IMUMeasurement().measure(image_path)
    else:
        result = {"error": f"Unknown mode: {mode}"}

    # Attach description to response if provided
    if object_desc:
        result['description'] = object_desc

    try:
        os.remove(image_path)
    except Exception:
        pass

    return jsonify(result)

@app.route('/health', methods=['GET'])
def health():
    return jsonify({"status": "ok"})

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)