import time
from ultralytics import FastSAM
FastSAM("FastSAM-s.pt").export(format="onnx", imgsz=640, opset=12, simplify=True, quantize=16)

# 1. Export FastSAM-s to ONNX at 640px (fast & browser-friendly)
fsam_pt = FastSAM("FastSAM-s.pt")
onnx_path = fsam_pt.export(format="onnx", imgsz=640, opset=12, simplify=True)
print(f"\nExported to: {onnx_path}")

# 2. Load exported ONNX model
fsam_onnx = YOLO(onnx_path, task="segment")
sample_img = "frontend/public/samples/sample-card.jpg"

t0 = time.time()
res = fsam_onnx(sample_img, imgsz=640, conf=0.4, iou=0.9)[0]
ms = (time.time() - t0) * 1000

print(f"FastSAM-s ONNX: {len(res.boxes)} objects segmented in {ms:.1f} ms")
res.save(filename="test_fastsam_onnx.jpg")
print("Saved test_fastsam_onnx.jpg — check if BOTH the card and notebook are masked!")