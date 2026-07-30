// ============================================================
// aiEngine.js - Smart decision engine with priority system
// ============================================================

class AIEngine {
  constructor() {
    this.lastAnnouncement = null;
    this.lastPriority = 99;
    this.lastAnnounceTime = 0;
  }

  /**
   * Analyze detections and produce the highest-priority guidance message.
   * @param {Array} detections - from COCO-SSD + extra metadata
   * @param {Object} frameSize - {width, height}
   * @returns {{message: string, priority: number, type: string} | null}
   */
  process(detections, frameSize) {
    if (!detections || detections.length === 0) {
      return null;
    }

    const events = [];
    const now = Date.now();

    for (const det of detections) {
      const event = this._evaluateDetection(det, frameSize);
      if (event) {
        events.push(event);
      }
    }

    if (events.length === 0) return null;

    // Sort by priority ascending (1 is highest)
    events.sort((a, b) => a.priority - b.priority);

    const top = events[0];

    // Anti-spam at engine level too
    const sameAsLast = this.lastAnnouncement === top.message;
    const timeSince = now - this.lastAnnounceTime;
    const minGap = top.priority <= 2 ? 1500 : 3000;

    if (sameAsLast && timeSince < minGap) {
      return null;
    }

    // Only announce if higher priority or enough time passed
    if (top.priority > this.lastPriority && timeSince < 2000) {
      // lower priority while recent higher one exists → skip
      return null;
    }

    this.lastAnnouncement = top.message;
    this.lastPriority = top.priority;
    this.lastAnnounceTime = now;

    return top;
  }

  _evaluateDetection(det, frameSize) {
    const cls = (det.class || "").toLowerCase();
    const score = det.score || 0;
    if (score < 0.4) return null;

    const bbox = det.bbox; // [x, y, width, height]
    const hRatio = bbox[3] / frameSize.height;
    const centerX = bbox[0] + bbox[2] / 2;
    const frameCenter = frameSize.width / 2;
    const relX = (centerX - frameCenter) / frameCenter; // -1 left … +1 right

    let direction = "ahead";
    if (relX < -0.35) direction = "on the left";
    else if (relX > 0.35) direction = "on the right";

    const distanceLabel = this._distanceLabel(hRatio);
    const isClose = hRatio >= CONFIG.distance.near;
    const isMedium = hRatio >= CONFIG.distance.medium;

    // ---- Priority 1: Collision risk ----
    if (isClose && this._isObstacleClass(cls)) {
      return {
        message: `Warning. Obstacle very close ${direction}.`,
        priority: CONFIG.priority.COLLISION,
        type: "collision"
      };
    }

    // ---- Priority 2: Vehicles ----
    if (this._isVehicle(cls)) {
      if (isClose) {
        return {
          message: `Warning. ${this._label(cls)} very close ${direction}.`,
          priority: CONFIG.priority.COLLISION,
          type: "collision"
        };
      }
      if (isMedium) {
        return {
          message: `${this._label(cls)} approaching ${direction}.`,
          priority: CONFIG.priority.MOVING_VEHICLE,
          type: "vehicle"
        };
      }
      return {
        message: `${this._label(cls)} ${direction}.`,
        priority: CONFIG.priority.MOVING_VEHICLE + 1,
        type: "vehicle"
      };
    }

    // ---- Priority 3: Stairs / special (heuristic via class or large vertical objects) ----
    // COCO doesn't have stairs; we simulate with "bench" or large furniture as proxy in demo
    // Real system would use custom model. For prototype we map some classes.
    if (cls === "bench" && isMedium) {
      return {
        message: `Possible stairs or step ${direction}.`,
        priority: CONFIG.priority.STAIRS,
        type: "stairs"
      };
    }

    // ---- Priority 4: People ----
    if (cls === "person") {
      if (isClose) {
        return {
          message: `Person very close ${direction}.`,
          priority: CONFIG.priority.PEOPLE,
          type: "person"
        };
      }
      if (isMedium) {
        return {
          message: `Person ${direction}.`,
          priority: CONFIG.priority.PEOPLE,
          type: "person"
        };
      }
      return {
        message: `Person ${direction}, farther away.`,
        priority: CONFIG.priority.PEOPLE + 1,
        type: "person"
      };
    }

    // ---- Priority 5: Traffic light ----
    if (cls === "traffic light") {
      // We cannot truly read color from COCO alone; announce presence
      return {
        message: `Traffic light ${direction}.`,
        priority: CONFIG.priority.TRAFFIC_LIGHT,
        type: "traffic"
      };
    }

    // ---- Animals ----
    if (cls === "dog" || cls === "cat") {
      return {
        message: `${this._label(cls)} ${direction}.`,
        priority: CONFIG.priority.OBJECT,
        type: "animal"
      };
    }

    // ---- Furniture / objects ----
    if (this._isFurniture(cls) || this._isObject(cls)) {
      if (isClose) {
        return {
          message: `${this._label(cls)} close ${direction}.`,
          priority: CONFIG.priority.OBJECT,
          type: "object"
        };
      }
      if (isMedium) {
        return {
          message: `${this._label(cls)} ${direction}.`,
          priority: CONFIG.priority.OBJECT + 1,
          type: "object"
        };
      }
    }

    return null;
  }

  _distanceLabel(hRatio) {
    if (hRatio >= CONFIG.distance.near) return "very close";
    if (hRatio >= CONFIG.distance.medium) return "nearby";
    if (hRatio >= CONFIG.distance.far) return "ahead";
    return "far";
  }

  _isVehicle(cls) {
    return ["car", "bus", "truck", "motorcycle", "bicycle"].includes(cls);
  }

  _isObstacleClass(cls) {
    return [
      "chair", "couch", "dining table", "bench", "fire hydrant",
      "backpack", "handbag", "umbrella", "bottle"
    ].includes(cls);
  }

  _isFurniture(cls) {
    return ["chair", "couch", "dining table", "bench"].includes(cls);
  }

  _isObject(cls) {
    return ["bottle", "backpack", "handbag", "umbrella", "stop sign"].includes(cls);
  }

  _label(cls) {
    return CONFIG.detection.classLabels[cls] || cls;
  }

  reset() {
    this.lastAnnouncement = null;
    this.lastPriority = 99;
    this.lastAnnounceTime = 0;
  }
}

const aiEngine = new AIEngine();
