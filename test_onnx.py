import time
from ultralytics import YOLO

# 1. Load nano segmentation model (auto-downloads ~6 MB weights)
pt_model = YOLO("yolo11n-seg.pt")

# 2. Export to ONNX (opset=12 ensures WebGPU compatibility in onnxruntime-web)
onnx_path = pt_model.export(format="onnx", imgsz=640, opset=12, simplify=True)
print(f"\nExported to: {onnx_path}")

# 3. Load the exported ONNX model via Ultralytics (uses onnxruntime under the hood)
onnx_model = YOLO(onnx_path, task="segment")

# 4. Test on one of your Quick Demo sample images
# Replace the filename below with your actual file inside frontend/public/samples/
sample_img = "frontend/public/samples/sample-card.jpg"

t0 = time.time()
pt_res = pt_model(sample_img, rect=False)[0]
pt_ms = (time.time() - t0) * 1000

t1 = time.time()
onnx_res = onnx_model(sample_img)[0]
onnx_ms = (time.time() - t1) * 1000

print(f"\n--- Results on {sample_img} ---")
print(f"PyTorch (.pt)  : {len(pt_res.boxes)} detections in {pt_ms:.1f} ms")
print(f"ONNX (.onnx)   : {len(onnx_res.boxes)} detections in {onnx_ms:.1f} ms")

# Save visual outputs side-by-side so you can inspect the masks
pt_res.save(filename="test_pt_output.jpg")
onnx_res.save(filename="test_onnx_output.jpg")
print("Saved test_pt_output.jpg and test_onnx_output.jpg — open both to compare!")