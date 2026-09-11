import unittest
import os
from server.measurement.reference import ReferenceMeasurement

class TestReferenceMeasurement(unittest.TestCase):
    def test_measurement(self):
        measurer = ReferenceMeasurement()
        
        # Create a simple test: you must place a photo here
        test_image_path = "tests/fixtures/book_with_card.jpg"
        
        # If test image doesn't exist, skip the test
        if not os.path.exists(test_image_path):
            print(f"⚠️ Test image not found at {test_image_path}")
            print("Please take a photo of a credit card next to a book and save it there.")
            return
        
        result = measurer.measure(test_image_path)
        print("\n📏 Measurement Result:")
        print(f"  Width: {result.get('width_cm')} cm")
        print(f"  Height: {result.get('height_cm')} cm")
        print(f"  Confidence: {result.get('confidence')}")
        print(f"  Mode: {result.get('mode')}")
        
        self.assertIn("width_cm", result)
        self.assertGreater(result.get("width_cm", 0), 0)

if __name__ == "__main__":
    unittest.main()