// ============================================================
// overlay.js - Canvas drawing for bounding boxes, poses, faces
// ============================================================

class OverlayRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.width = 0;
    this.height = 0;
  }

  resize(width, height) {
    this.width = width;
    this.height = height;
    this.canvas.width = width;
    this.canvas.height = height;
  }

  clear() {
    this.ctx.clearRect(0, 0, this.width, this.height);
  }

  /**
   * Draw everything for the current frame
   */
  draw(detections, poses = [], faces = [], stats = {}) {
    this.clear();

    // Draw detections
    for (const det of detections) {
      this._drawBBox(det);
    }

    // Draw poses
    for (const pose of poses) {
      this._drawPose(pose);
    }

    // Draw face landmarks (simple)
    for (const face of faces) {
      this._drawFace(face);
    }

    // HUD-style info is handled by HTML; optional extra on canvas
    if (stats.showFps) {
      this._drawHudText(stats);
    }
  }

  _drawBBox(det) {
    const [x, y, w, h] = det.bbox;
    const cls = (det.class || "").toLowerCase();
    const score = det.score || 0;
    const color = this._colorForClass(cls);

    this.ctx.lineWidth = 2.5;
    this.ctx.strokeStyle = color;
    this.ctx.fillStyle = color + "33"; // translucent fill

    // Rounded rectangle look
    this.ctx.beginPath();
    this.ctx.rect(x, y, w, h);
    this.ctx.stroke();
    this.ctx.fill();

    // Label background
    const label = `${CONFIG.detection.classLabels[cls] || cls} ${(score * 100).toFixed(0)}%`;
    this.ctx.font = "bold 13px 'Segoe UI', system-ui, sans-serif";
    const textWidth = this.ctx.measureText(label).width;
    const pad = 6;
    const labelH = 20;

    this.ctx.fillStyle = CONFIG.colors.textBg;
    this.ctx.fillRect(x, y - labelH - 2, textWidth + pad * 2, labelH);

    // Accent bar
    this.ctx.fillStyle = color;
    this.ctx.fillRect(x, y - labelH - 2, 3, labelH);

    // Text
    this.ctx.fillStyle = CONFIG.colors.text;
    this.ctx.fillText(label, x + pad, y - 7);

    // Distance indicator (small arc or bar at bottom of box)
    const hRatio = h / this.height;
    const distColor = hRatio >= CONFIG.distance.near
      ? "#ff3b5c"
      : hRatio >= CONFIG.distance.medium
        ? "#ff9f1c"
        : "#39ff14";
    this.ctx.fillStyle = distColor;
    this.ctx.fillRect(x, y + h - 3, w, 3);
  }

  _drawPose(pose) {
    if (!pose || !pose.keypoints) return;

    const keypoints = pose.keypoints;
    const color = CONFIG.colors.pose;

    // Connections (simplified MediaPipe / BlazePose style)
    const connections = [
      [0, 1], [1, 2], [2, 3], [3, 7],          // nose to left eye / ear
      [0, 4], [4, 5], [5, 6], [6, 8],          // nose to right
      [9, 10],                                 // mouth
      [11, 12],                                // shoulders
      [11, 13], [13, 15],                      // left arm
      [12, 14], [14, 16],                      // right arm
      [11, 23], [12, 24],                      // torso
      [23, 24],                                // hips
      [23, 25], [25, 27], [27, 29], [27, 31],  // left leg
      [24, 26], [26, 28], [28, 30], [28, 32]   // right leg
    ];

    // Draw bones
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = 2;
    this.ctx.lineCap = "round";

    for (const [i, j] of connections) {
      const a = keypoints[i];
      const b = keypoints[j];
      if (!a || !b) continue;
      const sa = a.score ?? a.visibility ?? 1;
      const sb = b.score ?? b.visibility ?? 1;
      if (sa < 0.3 || sb < 0.3) continue;

      this.ctx.beginPath();
      this.ctx.moveTo(a.x, a.y);
      this.ctx.lineTo(b.x, b.y);
      this.ctx.stroke();
    }

    // Draw joints
    for (const kp of keypoints) {
      const s = kp.score ?? kp.visibility ?? 1;
      if (s < 0.3) continue;
      this.ctx.beginPath();
      this.ctx.arc(kp.x, kp.y, 3.5, 0, Math.PI * 2);
      this.ctx.fillStyle = color;
      this.ctx.fill();
      this.ctx.strokeStyle = "#001a1a";
      this.ctx.lineWidth = 1;
      this.ctx.stroke();
    }
  }

  _drawFace(face) {
    // face can be {keypoints: [{x,y}, ...]} or MediaPipe face landmarks
    const pts = face.keypoints || face.landmarks || face;
    if (!Array.isArray(pts) || pts.length === 0) return;

    this.ctx.fillStyle = CONFIG.colors.face;
    this.ctx.strokeStyle = CONFIG.colors.face;
    this.ctx.lineWidth = 1;

    // Draw a subset of landmarks for performance (every Nth point)
    const step = pts.length > 100 ? 4 : 1;
    for (let i = 0; i < pts.length; i += step) {
      const p = pts[i];
      const x = p.x ?? p[0];
      const y = p.y ?? p[1];
      if (x == null || y == null) continue;
      this.ctx.beginPath();
      this.ctx.arc(x, y, 1.2, 0, Math.PI * 2);
      this.ctx.fill();
    }

    // Bounding box if available
    if (face.box) {
      const b = face.box;
      this.ctx.strokeStyle = CONFIG.colors.face;
      this.ctx.lineWidth = 1.5;
      this.ctx.strokeRect(b.xMin || b.x, b.yMin || b.y, b.width, b.height);
    }
  }

  _colorForClass(cls) {
    if (cls === "person") return CONFIG.colors.person;
    if (["car", "bus", "truck", "motorcycle", "bicycle"].includes(cls)) {
      return CONFIG.colors.vehicle;
    }
    if (["dog", "cat"].includes(cls)) return CONFIG.colors.animal;
    if (["chair", "couch", "dining table", "bench"].includes(cls)) {
      return CONFIG.colors.furniture;
    }
    if (["traffic light", "stop sign"].includes(cls)) return CONFIG.colors.traffic;
    if (["backpack", "handbag", "bottle", "umbrella", "fire hydrant"].includes(cls)) {
      return CONFIG.colors.obstacle;
    }
    return CONFIG.colors.default;
  }

  _drawHudText(stats) {
    // Minimal canvas HUD if needed; primary HUD is HTML
  }
}
