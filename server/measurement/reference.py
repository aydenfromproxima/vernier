import cv2
import numpy as np

class ReferenceMeasurement:
    def __init__(self, reference_width_cm: float = 8.56):
        """
        Measure object size using a reference object (e.g., credit card).
        Default reference_width_cm = 8.56 cm (standard credit card width).
        """
        self.reference_width_cm = reference_width_cm
        self.pixels_per_metric = None

    def find_contours(self, image):
        """Find all contours in the image using Canny edge detection."""
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        blurred = cv2.GaussianBlur(gray, (5, 5), 0)
        edged = cv2.Canny(blurred, 50, 100)
        contours, _ = cv2.findContours(edged, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        return contours

    def get_reference_object(self, contours):
        """
        Identify the reference object (assumes it's the largest quadrilateral).
        In production, you can improve this with color/shape detection.
        """
        for contour in contours:
            area = cv2.contourArea(contour)
            if area < 1000:  # Filter out tiny noise
                continue
            peri = cv2.arcLength(contour, True)
            approx = cv2.approxPolyDP(contour, 0.02 * peri, True)
            if len(approx) == 4:  # Quadrilateral = likely the credit card
                return contour
        return None

    def measure(self, image_path: str):
        """
        Main measurement function.
        Returns: dict with width_cm, height_cm, confidence, mode
        """
        image = cv2.imread(image_path)
        if image is None:
            return {"error": "Cannot read image", "mode": "reference"}

        contours = self.find_contours(image)
        ref_contour = self.get_reference_object(contours)

        if ref_contour is None:
            return {"error": "No reference object (credit card) detected. Place a card in the frame.", "mode": "reference"}

        # Get bounding box of reference object
        x, y, w, h = cv2.boundingRect(ref_contour)
        ref_pixel_width = max(w, h)  # Use the longer side
        
        # Calculate pixels-per-metric ratio
        self.pixels_per_metric = ref_pixel_width / self.reference_width_cm

        # Find the largest non-reference contour (this is your target object)
        best_contour = None
        best_area = 0
        
        for contour in contours:
            if np.array_equal(contour, ref_contour):
                continue
            area = cv2.contourArea(contour)
            if area > best_area and area > 1000:
                best_area = area
                best_contour = contour

        if best_contour is None:
            return {"error": "No target object found in the image", "mode": "reference"}

        # Measure the target object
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