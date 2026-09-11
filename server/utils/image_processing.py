import cv2
import numpy as np

def preprocess_for_measurement(image_path: str):
    """Load and preprocess image for measurement."""
    image = cv2.imread(image_path)
    if image is None:
        return None
    
    # Resize if too large (performance optimization)
    height, width = image.shape[:2]
    if width > 1920:
        scale = 1920 / width
        new_width = int(width * scale)
        new_height = int(height * scale)
        image = cv2.resize(image, (new_width, new_height))
    
    return image

def detect_edges(image):
    """Apply edge detection."""
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    blurred = cv2.GaussianBlur(gray, (5, 5), 0)
    return cv2.Canny(blurred, 50, 100)

def draw_measurements(image, contours, ref_contour, pixels_per_metric):
    """Draw bounding boxes and measurements on the image."""
    output = image.copy()
    
    for contour in contours:
        x, y, w, h = cv2.boundingRect(contour)
        cv2.rectangle(output, (x, y), (x + w, y + h), (0, 255, 0), 2)
        
        if pixels_per_metric:
            width_cm = w / pixels_per_metric
            height_cm = h / pixels_per_metric
            label = f"{width_cm:.1f} x {height_cm:.1f} cm"
            cv2.putText(output, label, (x, y - 10), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 0), 2)
    
    return output