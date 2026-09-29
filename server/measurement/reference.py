from email.mime import image

import cv2
import base64
import numpy as np


class ReferenceMeasurement:
    def __init__(self, reference_width_cm: float = 8.56, reference_height_cm: float = 5.398):
        self.reference_width_cm = reference_width_cm
        self.reference_height_cm = reference_height_cm
        self.reference_longer_cm = max(reference_width_cm, reference_height_cm)
        self.reference_ratio = self.reference_longer_cm / min(reference_width_cm, reference_height_cm)
        self.pixels_per_metric = None

    def find_contours(self, image):
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        blurred = cv2.GaussianBlur(gray, (5, 5), 0)
        edged = cv2.Canny(blurred, 50, 100)
        contours, _ = cv2.findContours(edged, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        return contours

    def get_reference_object(self, contours):
        """
        Identify the reference object (credit card) by aspect ratio.
        Credit card aspect ratio: 85.6 / 53.98 ≈ 1.586
        """
        target_ratio = self.reference_ratio
        best_contour = None
        best_diff = float('inf')

        print(f"\n--- DEBUG: Looking for reference with ratio ≈ {target_ratio:.3f} ---")
        for contour in contours:
            area = cv2.contourArea(contour)
            if area < 500:
                continue
            x, y, w, h = cv2.boundingRect(contour)
            if w == 0 or h == 0:
                continue
            ratio = max(w, h) / min(w, h)
            diff = abs(ratio - target_ratio)
            print(f"  contour → w={w}, h={h}, ratio={ratio:.3f}, diff={diff:.3f}, area={area:.0f}")

            if diff < 0.2 and diff < best_diff:
                best_diff = diff
                best_contour = contour

        if best_contour is None:
            print("  ❌ No contour matched the credit-card ratio.")
        else:
            x, y, w, h = cv2.boundingRect(best_contour)
            print(f"  ✅ Selected reference: w={w}, h={h}, diff={best_diff:.3f}")
        return best_contour

    def measure(self, image_path: str):
        image = cv2.imread(image_path)
        if image is None:
            return {"error": "Cannot read image", "mode": "reference"}
        
        contours = self.find_contours(image)
        ref_contour = self.get_reference_object(contours)
        
        if ref_contour is None:
            return {"error": "No reference object detected", "mode": "reference"}
        
        ref_x, ref_y, ref_w, ref_h = cv2.boundingRect(ref_contour)
        ref_pixel_width = max(ref_w, ref_h)
        self.pixels_per_metric = ref_pixel_width / self.reference_longer_cm
        
        best_contour = None
        best_area = 0
        for c in contours:
            if np.array_equal(c, ref_contour):
                continue
            area = cv2.contourArea(c)
            if area > best_area and area > 1000:
                best_area = area
                best_contour = c

        if best_contour is None:
            return {"error": "No target object found.", "mode": "reference"}
        
        tgt_x, tgt_y, tgt_w, tgt_h = cv2.boundingRect(best_contour)
        object_width_cm = tgt_w / self.pixels_per_metric
        object_height_cm = tgt_h / self.pixels_per_metric
        
        # --- Draw overlays ---
        # Green box = reference
        cv2.rectangle(image, (ref_x, ref_y), (ref_x + ref_w, ref_y + ref_h), (0, 255, 0), 4)
        cv2.putText(image, f"REF ({self.reference_longer_cm:.2f}cm)",
                    (ref_x, ref_y - 12), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 0), 2)
        
        # White box = target
        cv2.rectangle(image, (tgt_x, tgt_y), (tgt_x + tgt_w, tgt_y + tgt_h), (255, 255, 255), 4)
        cv2.putText(image, f"{object_width_cm:.1f} x {object_height_cm:.1f} cm",
                    (tgt_x, tgt_y - 12), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)
        
        # Encode as base64
        _, buf = cv2.imencode('.jpg', image, [cv2.IMWRITE_JPEG_QUALITY, 85])
        img_b64 = base64.b64encode(buf).decode('utf-8')
        
        
        return {
            "width_cm": round(object_width_cm, 2),
            "height_cm": round(object_height_cm, 2),
            "confidence": 0.95,
            "mode": "reference",
            "pixels_per_metric": round(self.pixels_per_metric, 2),
            "reference_box": [ref_x, ref_y, ref_w, ref_h],
            "target_box":    [tgt_x, tgt_y, tgt_w, tgt_h],
            "annotated_image": f"data:image/jpeg;base64,{img_b64}",
    }

        