import cv2
import base64
import numpy as np


class ReferenceMeasurement:
    def __init__(self, reference_width_cm: float = 8.56, reference_height_cm: float = 5.398):
        self.reference_width_cm = float(reference_width_cm)
        self.reference_height_cm = float(reference_height_cm)
        self.reference_longer_cm = max(self.reference_width_cm, self.reference_height_cm)
        self.reference_shorter_cm = min(self.reference_width_cm, self.reference_height_cm)
        self.reference_ratio = self.reference_longer_cm / self.reference_shorter_cm
        self.is_circular_ref = abs(self.reference_ratio - 1.0) < 0.05
        self.pixels_per_metric = None

    def _resize_if_needed(self, image: np.ndarray, max_dim: int = 1280) -> np.ndarray:
        h, w = image.shape[:2]
        if max(h, w) <= max_dim:
            return image
        scale = max_dim / max(h, w)
        return cv2.resize(image, (int(w * scale), int(h * scale)), interpolation=cv2.INTER_AREA)

    def _get_fastsam_contours(self, image: np.ndarray, fastsam_model):
        """
        Run FastSAM-s to get clean, class-agnostic pixel masks for every object in the frame.
        """
        if fastsam_model is None:
            return []

        results = fastsam_model(
            image,
            retina_masks=True,
            imgsz=640,
            conf=0.35,
            iou=0.85,
            verbose=False,
        )

        h, w = image.shape[:2]
        contours = []

        for r in results:
            if r.masks is None:
                continue
            for poly in r.masks.xy:
                if len(poly) < 4:
                    continue
                cnt = np.array(poly, dtype=np.int32).reshape((-1, 1, 2))
                cnt[:, 0, 0] = np.clip(cnt[:, 0, 0], 0, w - 1)
                cnt[:, 0, 1] = np.clip(cnt[:, 0, 1], 0, h - 1)
                contours.append(cnt)

        return contours

    def _extract_quad(self, contour: np.ndarray):
        peri = cv2.arcLength(contour, True)
        for eps in (0.02, 0.03, 0.04, 0.05):
            approx = cv2.approxPolyDP(contour, eps * peri, True)
            if len(approx) == 4 and cv2.isContourConvex(approx):
                return approx.reshape(4, 2).astype(np.float32)
        return None

    def _order_quad_points(self, pts: np.ndarray) -> np.ndarray:
        rect = np.zeros((4, 2), dtype=np.float32)
        s = pts.sum(axis=1)
        diff = np.diff(pts, axis=1).reshape(-1)
        rect[0] = pts[np.argmin(s)]      # top-left
        rect[2] = pts[np.argmax(s)]      # bottom-right
        rect[1] = pts[np.argmin(diff)]   # top-right
        rect[3] = pts[np.argmax(diff)]   # bottom-left
        return rect

    def _is_perspective_tilted(self, ordered_quad: np.ndarray) -> bool:
        """
        Trigger Homography if:
        1) Opposite edges differ by >8% (trapezoid perspective), OR
        2) Any corner deviates from 90° by >6° (rhombus / diamond shear).
        """
        tl, tr, br, bl = ordered_quad
        w_top = np.linalg.norm(tr - tl)
        w_bot = np.linalg.norm(br - bl)
        h_left = np.linalg.norm(bl - tl)
        h_right = np.linalg.norm(br - tr)

        w_skew = abs(w_top - w_bot) / max(w_top, w_bot, 1e-5)
        h_skew = abs(h_left - h_right) / max(h_left, h_right, 1e-5)
        if max(w_skew, h_skew) > 0.08:
            return True

        # Check internal corner angles for rhombus/diamond distortion
        pts = [tl, tr, br, bl]
        for i in range(4):
            v1 = pts[(i - 1) % 4] - pts[i]
            v2 = pts[(i + 1) % 4] - pts[i]
            cos_a = np.dot(v1, v2) / (np.linalg.norm(v1) * np.linalg.norm(v2) + 1e-6)
            angle_deg = np.degrees(np.arccos(np.clip(cos_a, -1.0, 1.0)))
            if abs(angle_deg - 90.0) > 6.0:
                return True

        return False

    def _compute_homography(self, ordered_quad: np.ndarray, px_per_cm: float = 100.0):
        tl, tr, br, bl = ordered_quad
        avg_w = (np.linalg.norm(tr - tl) + np.linalg.norm(br - bl)) / 2.0
        avg_h = (np.linalg.norm(bl - tl) + np.linalg.norm(br - tr)) / 2.0

        if avg_w >= avg_h:
            dst_w = self.reference_longer_cm * px_per_cm
            dst_h = self.reference_shorter_cm * px_per_cm
        else:
            dst_w = self.reference_shorter_cm * px_per_cm
            dst_h = self.reference_longer_cm * px_per_cm

        dst = np.array([
            [0.0, 0.0],
            [dst_w, 0.0],
            [dst_w, dst_h],
            [0.0, dst_h],
        ], dtype=np.float32)

        return cv2.getPerspectiveTransform(ordered_quad, dst)

    def _score_reference_candidate(self, contour: np.ndarray, img_shape):
        img_h, img_w = img_shape[:2]
        img_area = img_h * img_w
        area = cv2.contourArea(contour)

        # Small reference objects (cards, coins, notes) shouldn't take up >15% of the frame
        max_ref_share = 0.15 if self.reference_longer_cm <= 16.0 else 0.35
        if area < max(800, img_area * 0.004) or area > img_area * max_ref_share:
            return None, None, None

        rect = cv2.minAreaRect(contour)
        (_, _), (rw, rh), _ = rect
        if rw < 20 or rh < 20:
            return None, None, None

        quad = None if self.is_circular_ref else self._extract_quad(contour)
        ratio = max(rw, rh) / min(rw, rh)
        ratio_diff = abs(ratio - self.reference_ratio)

        if self.reference_ratio > 3.5:
            max_ratio_diff = 0.30 * self.reference_ratio
        else:
            max_ratio_diff = 0.35 if quad is not None else 0.25

        if ratio_diff > max_ratio_diff:
            return None, None, None

        rectangularity = area / (rw * rh)
        min_fill = 0.65 if (self.is_circular_ref or quad is not None) else 0.72
        if rectangularity < min_fill:
            return None, None, None

        vertex_bonus = 1.0 if quad is not None else 0.80
        ratio_score = max(0.0, 1.0 - (ratio_diff / max_ratio_diff))

        # Slight preference for smaller candidates when two objects share the same aspect ratio
        area_ratio = area / img_area
        compactness_bonus = max(0.0, 1.0 - (area_ratio / max_ref_share))

        score = (
            (0.45 * ratio_score)
            + (0.30 * min(rectangularity, 1.0))
            + (0.15 * vertex_bonus)
            + (0.10 * compactness_bonus)
        )
        return score, rect, quad

    def get_reference_object(self, contours, img_shape):
        best_contour, best_rect, best_quad, best_score = None, None, None, -1.0
        for contour in contours:
            score, rect, quad = self._score_reference_candidate(contour, img_shape)
            if score is not None and score > best_score:
                best_score, best_contour, best_rect, best_quad = score, contour, rect, quad
        return best_contour, best_rect, best_quad, best_score

    def _box_iou(self, b1, b2):
        x1, y1, w1, h1 = b1
        x2, y2, w2, h2 = b2
        xi1, yi1 = max(x1, x2), max(y1, y2)
        xi2, yi2 = min(x1 + w1, x2 + w2), min(y1 + h1, y2 + h2)
        inter = max(0, xi2 - xi1) * max(0, yi2 - yi1)
        union = (w1 * h1) + (w2 * h2) - inter
        return inter / union if union > 0 else 0.0

    def _select_target_object(self, contours, ref_contour, ref_rect, img_shape):
        img_h, img_w = img_shape[:2]
        img_area = img_h * img_w
        ref_bbox = cv2.boundingRect(ref_contour)
        ref_center = (float(ref_rect[0][0]), float(ref_rect[0][1]))

        best_contour = None
        best_score = -1.0

        for c in contours:
            area = cv2.contourArea(c)
            if area < max(2000, img_area * 0.015) or area > img_area * 0.65:
                continue

            # Ignore the desk/table enclosing the reference card
            if cv2.pointPolygonTest(c, ref_center, False) >= 0:
                continue

            # Ignore duplicates of the reference card
            c_bbox = cv2.boundingRect(c)
            if self._box_iou(c_bbox, ref_bbox) > 0.25:
                continue

            # Ignore background blankets/floor hugging >=2 edges of the frame
            x, y, w, h = c_bbox
            border_touches = sum([x <= 5, y <= 5, (x + w) >= img_w - 5, (y + h) >= img_h - 5])
            if border_touches >= 2:
                continue

            rect = cv2.minAreaRect(c)
            (_, _), (rw, rh), _ = rect
            if rw < 25 or rh < 25:
                continue

            # Ignore thin desk slots/grooves
            if (max(rw, rh) / min(rw, rh)) > 7.0:
                continue

            fill = area / (rw * rh)
            if fill < 0.55:
                continue

            score = area * fill
            if score > best_score:
                best_score = score
                best_contour = c

        return best_contour

    def measure(self, image_path: str, fastsam_model=None, depth_estimator=None):
        image = cv2.imread(image_path)
        if image is None:
            return {"error": "Cannot read image", "mode": "reference"}
        return self.measure_array(image, fastsam_model=fastsam_model, depth_estimator=depth_estimator)

    def measure_array(self, image: np.ndarray, fastsam_model=None, depth_estimator=None):
        image = self._resize_if_needed(image)

        # Segment every object in the photo using FastSAM-s
        contours = self._get_fastsam_contours(image, fastsam_model)
        if not contours:
            return {
                "error": "FastSAM could not segment any objects. Try better lighting.",
                "mode": "reference",
                "confidence": 0.0,
            }

        ref_contour, ref_rect, ref_quad, ref_score = self.get_reference_object(contours, image.shape)
        if ref_contour is None or ref_rect is None:
            return {
                "error": "No reference object detected. Make sure the full card is visible.",
                "mode": "reference",
                "confidence": 0.0,
            }

        target_contour = self._select_target_object(contours, ref_contour, ref_rect, image.shape)
        if target_contour is None:
            return {
                "error": "Reference found, but no target object detected.",
                "mode": "reference",
                "confidence": 0.0,
            }

        (_, _), (ref_rw, ref_rh), _ = ref_rect
        ppm_long = max(ref_rw, ref_rh) / self.reference_longer_cm
        ppm_short = min(ref_rw, ref_rh) / self.reference_shorter_cm
        self.pixels_per_metric = (ppm_long + ppm_short) / 2.0

        perspective_corrected = False
        ordered_ref_quad = None

        # Guarded Homography: only apply when the reference card is genuinely tilted
        if ref_quad is not None and not self.is_circular_ref:
            ordered_ref_quad = self._order_quad_points(ref_quad)
            if self._is_perspective_tilted(ordered_ref_quad):
                try:
                    px_per_cm = 100.0
                    H = self._compute_homography(ordered_ref_quad, px_per_cm=px_per_cm)
                    
                    hull = cv2.convexHull(target_contour)
                    clean_poly = cv2.approxPolyDP(hull, 0.02 * cv2.arcLength(hull, True), True)
                    warped_tgt = cv2.perspectiveTransform(clean_poly.astype(np.float32), H)
                
                    
                    
                    (_, _), (wt_w, wt_h), _ = cv2.minAreaRect(warped_tgt)
                    cand_w = max(wt_w, wt_h) / px_per_cm
                    cand_h = min(wt_w, wt_h) / px_per_cm
                    if 0.5 < cand_w < 300.0 and 0.5 < cand_h < 300.0:
                        object_width_cm = cand_w
                        object_height_cm = cand_h
                        perspective_corrected = True
                except cv2.error:
                    perspective_corrected = False

        tgt_rect = cv2.minAreaRect(target_contour)
        if not perspective_corrected:
            (_, _), (tgt_rw, tgt_rh), _ = tgt_rect
            object_width_cm = max(tgt_rw, tgt_rh) / self.pixels_per_metric
            object_height_cm = min(tgt_rw, tgt_rh) / self.pixels_per_metric

        scale_consistency = 1.0 - min(1.0, abs(ppm_long - ppm_short) / max(ppm_long, ppm_short))
        base_conf = (0.65 * ref_score) + (0.35 * (0.95 if perspective_corrected else scale_consistency))
        confidence = round(max(0.1, min(0.99, base_conf)), 2)

        depth_cm = None
        if depth_estimator is not None:
            d3 = depth_estimator.estimate(
                image,
                ref_contour=ref_contour,
                target_contour=target_contour,
                pixels_per_metric=self.pixels_per_metric,
                is_tilted=perspective_corrected,
            )
            depth_cm = d3["depth_cm"]

            # Draw cuboid polygon (magenta) and detected vertical height edges (orange)
            if d3["cuboid_poly"] is not None:
                cv2.polylines(image, [d3["cuboid_poly"]], True, (255, 0, 255), 2)
            for p1, p2, _ in d3["vertical_edges"][:3]:
                cv2.line(image, p1, p2, (0, 165, 255), 3)

        # Draw clean overlays on the original image
        if perspective_corrected and ordered_ref_quad is not None:
            cv2.polylines(image, [np.intp(ordered_ref_quad)], True, (0, 255, 0), 3)
        else:
            cv2.drawContours(image, [np.intp(cv2.boxPoints(ref_rect))], 0, (0, 255, 0), 3)

        rx, ry, rw, rh = cv2.boundingRect(ref_contour)
        ref_label = f"REF ({self.reference_longer_cm:.1f}x{self.reference_shorter_cm:.1f}cm)"
        if perspective_corrected:
            ref_label += " [3D-FLAT]"
        cv2.putText(
            image, ref_label, (rx, max(25, ry - 10)),
            cv2.FONT_HERSHEY_SIMPLEX, 0.65, (0, 255, 0), 2,
        )

        if depth_estimator is None:
            hull = cv2.convexHull(target_contour)
            clean_poly = cv2.approxPolyDP(hull, 0.02 * cv2.arcLength(hull, True), True)
            cv2.polylines(image, [clean_poly], True, (255, 0, 255), 3)
            
        
        tx, ty, tw, th = cv2.boundingRect(target_contour)
        cv2.putText(
            image, f"{object_width_cm:.1f} x {object_height_cm:.1f} cm",
            (tx, max(25, ty - 10)), cv2.FONT_HERSHEY_SIMPLEX, 0.75, (255, 255, 255), 2,
        )

        _, buf = cv2.imencode('.jpg', image, [cv2.IMWRITE_JPEG_QUALITY, 85])
        img_b64 = base64.b64encode(buf).decode('utf-8')

        return {
            "width_cm": round(object_width_cm, 2),
            "height_cm": round(object_height_cm, 2),
            "depth_cm": depth_cm,
            "confidence": confidence,
            "mode": "reference",
            "perspective_corrected": perspective_corrected,
            "pixels_per_metric": round(self.pixels_per_metric, 2),
            "reference_box": [int(rx), int(ry), int(rw), int(rh)],
            "target_box": [int(tx), int(ty), int(tw), int(th)],
            "annotated_image": f"data:image/jpeg;base64,{img_b64}",
        }