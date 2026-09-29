import cv2
import numpy as np
import os
import json
import random

OUTPUT_DIR = "tests/fixtures"
os.makedirs(OUTPUT_DIR, exist_ok=True)

# Credit card real dimensions (cm)
CARD_W_CM = 8.56
CARD_H_CM = 5.398
CARD_RATIO = CARD_W_CM / CARD_H_CM  # 1.586

# Pixels per cm — fixed for all synthetic images
PX_PER_CM = 10

random.seed(42)  # reproducible
np.random.seed(42)


def random_background(w, h):
    """Return a random background: solid color, gradient, or noise."""
    choice = random.choice(['solid', 'gradient', 'noise'])
    if choice == 'solid':
        color = tuple(random.randint(180, 255) for _ in range(3))
        return np.full((h, w, 3), color, dtype=np.uint8)
    elif choice == 'gradient':
        bg = np.zeros((h, w, 3), dtype=np.uint8)
        c1 = np.array([random.randint(180, 255) for _ in range(3)])
        c2 = np.array([random.randint(180, 255) for _ in range(3)])
        for y in range(h):
            t = y / h
            bg[y, :] = (c1 * (1 - t) + c2 * t).astype(np.uint8)
        return bg
    else:  # noise
        bg = np.random.randint(200, 255, (h, w, 3), dtype=np.uint8)
        return bg


def add_noise(image, strength=10):
    noise = np.random.normal(0, strength, image.shape).astype(np.int16)
    noisy = np.clip(image.astype(np.int16) + noise, 0, 255).astype(np.uint8)
    return noisy


def apply_perspective(image, strength=0.02):
    """Apply a slight random perspective warp."""
    h, w = image.shape[:2]
    max_shift = int(min(h, w) * strength)

    src = np.float32([[0, 0], [w, 0], [w, h], [0, h]])
    dst = np.float32([
        [random.randint(0, max_shift), random.randint(0, max_shift)],
        [w - random.randint(0, max_shift), random.randint(0, max_shift)],
        [w - random.randint(0, max_shift), h - random.randint(0, max_shift)],
        [random.randint(0, max_shift), h - random.randint(0, max_shift)],
    ])
    M = cv2.getPerspectiveTransform(src, dst)
    return cv2.warpPerspective(image, M, (w, h), borderMode=cv2.BORDER_REPLICATE)


def draw_object(image, x, y, w, h, color=(40, 40, 40)):
    cv2.rectangle(image, (x, y), (x + w, y + h), color, -1)
    return image


def create_test_image(idx, target_w_cm, target_h_cm):
    """Create one synthetic test image with randomized layout."""
    # Canvas size (randomize slightly)
    canvas_w = random.randint(1000, 1400)
    canvas_h = random.randint(700, 1000)

    image = random_background(canvas_w, canvas_h)

    # Card dimensions in pixels (with slight random jitter)
    card_w_px = int(CARD_W_CM * PX_PER_CM)
    card_h_px = int(CARD_H_CM * PX_PER_CM)

    # Target object dimensions in pixels
    obj_w_px = int(target_w_cm * PX_PER_CM)
    obj_h_px = int(target_h_cm * PX_PER_CM)

    # Random positions, ensuring no overlap
    card_x = random.randint(20, canvas_w - card_w_px - 20)
    card_y = random.randint(20, canvas_h - card_h_px - 20)

    # Keep trying until target doesn't overlap the card
    for _ in range(20):
        obj_x = random.randint(20, canvas_w - obj_w_px - 20)
        obj_y = random.randint(20, canvas_h - obj_h_px - 20)
        # Check overlap with card
        if (obj_x + obj_w_px < card_x or obj_x > card_x + card_w_px or
                obj_y + obj_h_px < card_y or obj_y > card_y + card_h_px):
            break

    # Draw card (dark) and object (dark, different shade)
    draw_object(image, card_x, card_y, card_w_px, card_h_px, color=(30, 30, 30))
    draw_object(image, obj_x, obj_y, obj_w_px, obj_h_px, color=(50, 50, 50))

    # Apply random augmentations
    if random.random() < 0.5:
        image = add_noise(image, strength=random.randint(5, 15))
    if random.random() < 0.3:
        ksize = random.choice([3, 5])
        image = cv2.GaussianBlur(image, (ksize, ksize), 0)
    if random.random() < 0.3:
        image = apply_perspective(image, strength=random.uniform(0.005, 0.015))

    filename = f"synth_{idx:04d}.jpg"
    filepath = os.path.join(OUTPUT_DIR, filename)
    cv2.imwrite(filepath, image)

    return {
        "filename": filename,
        "expected_width_cm": target_w_cm,
        "expected_height_cm": target_h_cm,
        "card_position": [card_x, card_y, card_w_px, card_h_px],
        "object_position": [obj_x, obj_y, obj_w_px, obj_h_px]
    }


def main():
    print("🧪 Generating synthetic test data...")

    # Target object sizes (width, height in cm)
    # Range: small (5x3) to large (40x30)
    sizes = [
        (5, 3),
        (8, 6),
        (12, 7),
        (15, 10),
        (20, 15),
        (25, 18),
        (30, 22),
        (35, 25),
        (40, 30),
    ]

    ground_truth = []
    total = 100

    for i in range(total):
        w_cm, h_cm = random.choice(sizes)
        # Add slight jitter to dimensions (simulate imperfect objects)
        w_cm = round(w_cm * random.uniform(0.9, 1.1), 2)
        h_cm = round(h_cm * random.uniform(0.9, 1.1), 2)
        gt = create_test_image(i, w_cm, h_cm)
        ground_truth.append(gt)

        if (i + 1) % 20 == 0:
            print(f"   Generated {i + 1}/{total}")

    # Save ground truth JSON
    gt_path = os.path.join(OUTPUT_DIR, "ground_truth.json")
    with open(gt_path, "w") as f:
        json.dump(ground_truth, f, indent=2)

    print(f"\n✅ {total} test images created in {OUTPUT_DIR}/")
    print(f"✅ Ground truth saved to {gt_path}")


if __name__ == "__main__":
    main()