import cv2
import numpy as np
import os

os.makedirs("tests/fixtures", exist_ok=True)

def create_test_image(filename, ref_w_px, obj_w_px, obj_h_px):
    """Create synthetic image: white bg, black rectangle (card) + black rectangle (object)"""
    img = np.ones((800, 1000, 3), dtype=np.uint8) * 255

    # Reference card (aspect ratio 85.6 x 53.98 mm)
    ref_h_px = int(ref_w_px * 53.98 / 85.6)
    cv2.rectangle(img, (50, 50), (50 + ref_w_px, 50 + ref_h_px), (0, 0, 0), -1)

    # Target object
    cv2.rectangle(img, (300, 300), (300 + obj_w_px, 300 + obj_h_px), (0, 0, 0), -1)

    cv2.imwrite(f"tests/fixtures/{filename}", img)
    print(f"Created {filename}")

# Scenario 1: Book 20cm x 15cm, card = 8.56cm (pixel ratio 10 px/cm)
# Card pixels = 85.6, Book = 200 x 150 px
create_test_image("test_book_20x15.jpg", ref_w_px=86, obj_w_px=200, obj_h_px=150)

# Scenario 2: Mouse 12cm x 7cm
create_test_image("test_mouse_12x7.jpg", ref_w_px=86, obj_w_px=120, obj_h_px=70)

# Scenario 3: Laptop 35cm x 25cm
create_test_image("test_laptop_35x25.jpg", ref_w_px=86, obj_w_px=350, obj_h_px=250)

# Scenario 4: Small object 5cm x 3cm
create_test_image("test_small_5x3.jpg", ref_w_px=86, obj_w_px=50, obj_h_px=30)

print("\n✅ Test images created in tests/fixtures/")