// ============================================================
// config.js - Central configuration for Smart Glasses AI
// ============================================================

const CONFIG = {
  // Camera settings
  camera: {
    width: 640,
    height: 480,
    facingMode: "environment", // rear camera preferred on mobile
    frameRate: 30
  },

  // Detection models & thresholds
  detection: {
    cocoSsd: {
      modelUrl: "https://storage.googleapis.com/tfjs-models/savedmodel/ssdlite_mobilenet_v2/model.json",
      scoreThreshold: 0.45,
      maxDetections: 20
    },
    // Classes we care about from COCO-SSD
    relevantClasses: [
      "person", "bicycle", "car", "motorcycle", "bus", "truck",
      "dog", "cat", "chair", "couch", "dining table", "bottle",
      "backpack", "handbag", "umbrella", "traffic light", "stop sign",
      "bench", "fire hydrant"
    ],
    // Mapping for friendlier names
    classLabels: {
      "person": "Person",
      "bicycle": "Bicycle",
      "car": "Car",
      "motorcycle": "Motorcycle",
      "bus": "Bus",
      "truck": "Truck",
      "dog": "Dog",
      "cat": "Cat",
      "chair": "Chair",
      "couch": "Couch",
      "dining table": "Table",
      "bottle": "Bottle",
      "backpack": "Backpack",
      "handbag": "Bag",
      "umbrella": "Umbrella",
      "traffic light": "Traffic Light",
      "stop sign": "Stop Sign",
      "bench": "Bench",
      "fire hydrant": "Fire Hydrant"
    }
  },

  // Distance approximation (relative to bbox height / frame height)
  // Larger bbox = closer object
  distance: {
    near: 0.45,      // bbox height ratio → "very close" / collision risk
    medium: 0.25,    // medium distance
    far: 0.12        // far
  },

  // Speech / Anti-spam
  speech: {
    rate: 1.05,
    pitch: 1.0,
    volume: 1.0,
    lang: "en-US",
    cooldownMs: 3000,           // minimum time between same message
    priorityCooldownMs: 1500    // shorter cooldown for high priority
  },

  // Priority levels (lower number = higher priority)
  priority: {
    COLLISION: 1,
    MOVING_VEHICLE: 2,
    STAIRS: 3,
    PEOPLE: 4,
    TRAFFIC_LIGHT: 5,
    CROSSWALK: 6,
    OBJECT: 7
  },

  // Visual overlay colors (futuristic neon)
  colors: {
    person: "#00f5ff",
    vehicle: "#ff3b5c",
    animal: "#ff9f1c",
    furniture: "#7b2cbf",
    obstacle: "#ff006e",
    traffic: "#39ff14",
    default: "#00d4ff",
    pose: "#00ff9f",
    face: "#ff4d6d",
    skeleton: "#00f5ff",
    textBg: "rgba(0, 10, 20, 0.75)",
    text: "#e0f7ff"
  },

  // UI
  ui: {
    maxObjectListItems: 12
  }
};

// Freeze to prevent accidental mutation
Object.freeze(CONFIG);
Object.freeze(CONFIG.camera);
Object.freeze(CONFIG.detection);
Object.freeze(CONFIG.distance);
Object.freeze(CONFIG.speech);
Object.freeze(CONFIG.priority);
Object.freeze(CONFIG.colors);
Object.freeze(CONFIG.ui);
