import cv2
import numpy as np


class ReferenceMeasurement:
    def __init__(self, reference_width_cm: float = 8.56):
        self.reference_width_cm = reference_width_cm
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
        target_ratio = self.reference_width_cm / 5.398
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
            return {"error": "No reference object detected.", "mode": "reference"}

        x, y, w, h = cv2.boundingRect(ref_contour)
        ref_pixel_width = max(w, h)
        self.pixels_per_metric = ref_pixel_width / self.reference_width_cm

        # Find the largest non-reference contour (the target object)
        best_contour = None
        best_area = 0
        for contour in contours:
            if np.array_equal(contour, ref_contour):
                continue
            area = cv2.contourArea(contour)
            if area > best_area and area > 500:
                best_area = area
                best_contour = contour

        if best_contour is None:
            return {"error": "No target object found", "mode": "reference"}

        x, y, w, h = cv2.boundingRect(best_contour)
        object_width_cm = w / self.pixels_per_metric
        object_height_cm = h / self.pixels_per_metric

        return {
            "width_cm": round(object_width_cm, 2),
            "height_cm": round(object_height_cm, 2),
            "confidence": 0.98,
            "mode": "reference",
            "pixels_per_metric": round(self.pixels_per_metric, 2)
        }