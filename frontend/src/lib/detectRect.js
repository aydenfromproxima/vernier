// Returns array of quadrilaterals { pts: [[x,y]*4], area } from an RGBA cv.Mat
export function detectQuads(cv, src) {
  const gray = new cv.Mat();
  cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY);

  const blurred = new cv.Mat();
  cv.GaussianBlur(gray, blurred, new cv.Size(5, 5), 0);

  const edges = new cv.Mat();
  cv.Canny(blurred, edges, 50, 150);

  const contours = new cv.MatVector();
  const hierarchy = new cv.Mat();
  cv.findContours(edges, contours, hierarchy, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE);

  const quads = [];
  for (let i = 0; i < contours.size(); i++) {
    const c = contours.get(i);
    const area = cv.contourArea(c);
    if (area < 1200) { c.delete(); continue; }

    const peri = cv.arcLength(c, true);
    const approx = new cv.Mat();
    cv.approxPolyDP(c, approx, 0.02 * peri, true);

    if (approx.rows === 4) {
      const pts = [];
      for (let j = 0; j < 4; j++) {
        pts.push([approx.data32S[j * 2], approx.data32S[j * 2 + 1]]);
      }
      quads.push({ pts, area });
    }
    approx.delete();
    c.delete();
  }
  contours.delete(); hierarchy.delete();
  edges.delete(); blurred.delete(); gray.delete();
  return quads;
}