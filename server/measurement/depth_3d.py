import cv2
from matplotlib import lines
import numpy as np
from PIL import Image
from transformers import pipeline


class Depth3DEstimator:
    def __init__(self):
        # Lightweight open-source monocular depth model (runs on CPU)
        self.pipe = pipeline(
            task="depth-estimation",
            model="depth-anything/Depth-Anything-V2-Small-hf",
        )

    def _get_depth_map(self, image_bgr: np.ndarray) -> np.ndarray:
        """Return a float32 depth map resized to match image_bgr (higher = closer to camera)."""
        rgb = cv2.cvtColor(image_bgr, cv2.COLOR_BGR2RGB)
        pil_img = Image.fromarray(rgb)
        out = self.pipe(pil_img)
        depth = np.array(out["depth"], dtype=np.float32)
        h, w = image_bgr.shape[:2]
        if depth.shape[:2] != (h, w):
            depth = cv2.resize(depth, (w, h), interpolation=cv2.INTER_LINEAR)
        return depth

    def _extract_cuboid_edges(self, image_bgr: np.ndarray, target_contour: np.ndarray):
        """
        Fit a 6-vertex (or 4-vertex) polygon to the target silhouette and find
        strong vertical edges inside the mask (matching a 2-point perspective cuboid).
        """
        h, w = image_bgr.shape[:2]
        mask = np.zeros((h, w), dtype=np.uint8)
        cv2.drawContours(mask, [target_contour], -1, 255, thickness=cv2.FILLED)

        # 1. Fit outer polygon (cuboid silhouette is typically 6 vertices at an angle)
        hull = cv2.convexHull(target_contour)
        peri = cv2.arcLength(hull, True)
        poly = cv2.approxPolyDP(hull, 0.025 * peri, True)

        # 2. Detect internal & boundary vertical edges using HoughLinesP
        gray = cv2.cvtColor(image_bgr, cv2.COLOR_BGR2GRAY)
        edges = cv2.Canny(cv2.GaussianBlur(gray, (5, 5), 0), 40, 120)
        masked_edges = cv2.bitwise_and(edges, edges, mask=mask)

        x, y, bw, bh = cv2.boundingRect(target_contour)
        min_len = max(18, int(bh * 0.12))
        lines = cv2.HoughLinesP(
            masked_edges,
            rho=1,
            theta=np.pi / 180,
            threshold=30,
            minLineLength=min_len,
            maxLineGap=10,
        )

        vertical_edges = []
        if lines is not None:
            for x1, y1, x2, y2 in lines.reshape(-1, 4):
                angle = abs(np.degrees(np.arctan2(y2 - y1, x2 - x1)))
                # Keep near-vertical edges (75° to 105°)
                if 75.0 <= angle <= 105.0:
                    length = float(np.hypot(x2 - x1, y2 - y1))

        # Sort longest vertical edges first (front corner edge is usually the cleanest)
        vertical_edges.sort(key=lambda e: e[2], reverse=True)
        return poly, vertical_edges[:5]

    def estimate(
        self,
        image_bgr: np.ndarray,
        ref_contour: np.ndarray,
        target_contour: np.ndarray,
        pixels_per_metric: float,
        is_tilted: bool = False,
    ) -> dict:
        """
        Estimate 3D thickness/height (cm) and return cuboid geometry for drawing.
        """
        h, w = image_bgr.shape[:2]
        depth_map = self._get_depth_map(image_bgr)

        # Masks for reference card (table plane, Z=0) and target object
        ref_mask = np.zeros((h, w), dtype=np.uint8)
        cv2.drawContours(ref_mask, [ref_contour], -1, 255, thickness=cv2.FILLED)

        tgt_mask = np.zeros((h, w), dtype=np.uint8)
        cv2.drawContours(tgt_mask, [target_contour], -1, 255, thickness=cv2.FILLED)

        # Sample table depth from reference card + a ring around the target
        ring_outer = cv2.dilate(tgt_mask, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (41, 41)))
        ring_mask = cv2.subtract(ring_outer, tgt_mask)

        table_vals = np.concatenate([depth_map[ref_mask > 0], depth_map[ring_mask > 0]])
        tgt_vals = depth_map[tgt_mask > 0]

        if len(table_vals) < 50 or len(tgt_vals) < 50:
            return {"depth_cm": 0.0, "cuboid_poly": None, "vertical_edges": []}

        # Relative height signal from Depth Anything V2 (top 20% of target vs table median)
        table_depth = float(np.median(table_vals))
        top_depth = float(np.percentile(tgt_vals, 85))
        depth_range = max(float(np.percentile(depth_map, 98) - np.percentile(depth_map, 2)), 1e-5)
        rel_elevation = max(0.0, (top_depth - table_depth) / depth_range)

        # Extract cuboid polygon + vertical edges
        poly, vertical_edges = self._extract_cuboid_edges(image_bgr, target_contour)

        # Combine geometric vertical edge length (when tilted) with depth map elevation
        if is_tilted and vertical_edges and pixels_per_metric > 0:
            # Median of top 3 vertical edges in cm, sanity-capped by depth elevation
            edge_lengths_cm = [e[2] / pixels_per_metric for e in vertical_edges[:3]]
            geom_height_cm = float(np.median(edge_lengths_cm))
            # If depth map says the object is flat (e.g. a sheet of paper), dampen false edges
            if rel_elevation < 0.03:
                depth_cm = round(rel_elevation * 15.0, 2)
            else:
                depth_cm = round(geom_height_cm, 2)
        else:
            # Top-down view: rely on calibrated relative depth elevation
            depth_cm = round(rel_elevation * 22.0, 2)

        return {
            "depth_cm": depth_cm,
            "cuboid_poly": poly,
            "vertical_edges": vertical_edges,
        }