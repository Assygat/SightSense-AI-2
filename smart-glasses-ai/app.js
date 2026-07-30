// ============================================================
// app.js - Main application controller
// ============================================================

class SmartGlassesApp {
  constructor() {
    // DOM elements
    this.video = document.getElementById("camera-feed");
    this.canvas = document.getElementById("overlay-canvas");
    this.btnStart = document.getElementById("btn-start");
    this.btnStop = document.getElementById("btn-stop");
    this.btnVoice = document.getElementById("btn-voice");
    this.btnSettings = document.getElementById("btn-settings");
    this.statusEl = document.getElementById("ai-status");
    this.fpsEl = document.getElementById("fps-value");
    this.procTimeEl = document.getElementById("proc-time");
    this.objCountEl = document.getElementById("obj-count");
    this.objectListEl = document.getElementById("object-list");
    this.lastMessageEl = document.getElementById("last-message");
    this.loadingOverlay = document.getElementById("loading-overlay");
    this.loadingText = document.getElementById("loading-text");
    this.settingsPanel = document.getElementById("settings-panel");

    // State
    this.running = false;
    this.rafId = null;
    this.lastFrameTime = 0;
    this.fps = 0;
    this.frameCount = 0;
    this.fpsTimer = 0;
    this.voiceEnabled = true;
    this.overlay = null;

    // Bind
    this._loop = this._loop.bind(this);
    this._onStart = this._onStart.bind(this);
    this._onStop = this._onStop.bind(this);
    this._onVoiceToggle = this._onVoiceToggle.bind(this);
    this._onSettings = this._onSettings.bind(this);

    this._bindUI();
  }

  _bindUI() {
    this.btnStart.addEventListener("click", this._onStart);
    this.btnStop.addEventListener("click", this._onStop);
    this.btnVoice.addEventListener("click", this._onVoiceToggle);
    this.btnSettings.addEventListener("click", this._onSettings);

    // Settings close
    const closeBtn = document.getElementById("settings-close");
    if (closeBtn) closeBtn.addEventListener("click", () => {
      this.settingsPanel.classList.remove("open");
    });

    // Threshold slider
    const thresh = document.getElementById("score-threshold");
    if (thresh) {
      thresh.addEventListener("input", (e) => {
        CONFIG.detection.cocoSsd.scoreThreshold = parseFloat(e.target.value);
        document.getElementById("threshold-value").textContent = e.target.value;
      });
    }
  }

  async init() {
    this.overlay = new OverlayRenderer(this.canvas);
    this._setStatus("Initializing…", "idle");
    this.loadingOverlay.classList.add("visible");

    try {
      // Load models first (progress updates)
      await detectionEngine.loadModels((msg) => {
        this.loadingText.textContent = msg;
      });

      this.loadingOverlay.classList.remove("visible");
      this._setStatus("Ready – press Start AI", "ready");
      this.btnStart.disabled = false;
      speechManager.speak("Smart glasses AI ready.", 1, true);
    } catch (err) {
      this.loadingText.textContent = "Model load failed: " + err.message;
      this._setStatus("Error loading models", "error");
      console.error(err);
    }
  }

  async _onStart() {
    if (this.running) return;

    this.btnStart.disabled = true;
    this._setStatus("Starting camera…", "loading");

    try {
      await cameraManager.start(this.video);

      // Match canvas to video
      const { width, height } = cameraManager.getFrameSize();
      this.overlay.resize(width, height);

      this.running = true;
      this.btnStop.disabled = false;
      this.btnStart.disabled = true;
      this._setStatus("AI Active", "active");
      speechManager.resetHistory();
      aiEngine.reset();
      speechManager.speak("AI vision started.", 1, true);

      this.lastFrameTime = performance.now();
      this.fpsTimer = performance.now();
      this.frameCount = 0;
      this.rafId = requestAnimationFrame(this._loop);
    } catch (err) {
      this._setStatus("Camera error", "error");
      this.btnStart.disabled = false;
      alert(err.message || "Could not access camera. Please grant permission and use HTTPS or localhost.");
      console.error(err);
    }
  }

  _onStop() {
    this.running = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    cameraManager.stop();
    speechManager.cancel();
    this.overlay.clear();
    this.btnStart.disabled = false;
    this.btnStop.disabled = true;
    this._setStatus("Stopped", "idle");
    this.objectListEl.innerHTML = "";
    this.objCountEl.textContent = "0";
    this.lastMessageEl.textContent = "—";
    speechManager.speak("AI vision stopped.", 1, true);
  }

  _onVoiceToggle() {
    this.voiceEnabled = !this.voiceEnabled;
    speechManager.setEnabled(this.voiceEnabled);
    this.btnVoice.classList.toggle("active", this.voiceEnabled);
    this.btnVoice.querySelector("span").textContent = this.voiceEnabled ? "Voice ON" : "Voice OFF";
    if (this.voiceEnabled) {
      speechManager.speak("Voice guidance enabled.", 5, true);
    }
  }

  _onSettings() {
    this.settingsPanel.classList.toggle("open");
  }

  async _loop(timestamp) {
    if (!this.running) return;

    // FPS calculation
    this.frameCount++;
    if (timestamp - this.fpsTimer >= 1000) {
      this.fps = this.frameCount;
      this.frameCount = 0;
      this.fpsTimer = timestamp;
      this.fpsEl.textContent = this.fps;
    }

    // Run detection every frame (models are lightweight enough for demo)
    if (cameraManager.isActive() && detectionEngine.isReady()) {
      try {
        const result = await detectionEngine.detect(this.video);
        const { detections, poses, faces, processTimeMs } = result;

        // Update overlay
        this.overlay.draw(detections, poses, faces);

        // Update UI stats
        this.procTimeEl.textContent = processTimeMs.toFixed(0) + " ms";
        this.objCountEl.textContent = detections.length;
        this._updateObjectList(detections);

        // AI decision engine
        const frameSize = cameraManager.getFrameSize();
        const decision = aiEngine.process(detections, frameSize);
        if (decision) {
          this.lastMessageEl.textContent = decision.message;
          this.lastMessageEl.classList.add("highlight");
          setTimeout(() => this.lastMessageEl.classList.remove("highlight"), 600);
          speechManager.speak(decision.message, decision.priority);
        }
      } catch (e) {
        console.warn("[App] Loop error:", e);
      }
    }

    this.rafId = requestAnimationFrame(this._loop);
  }

  _updateObjectList(detections) {
    const sorted = [...detections].sort((a, b) => b.score - a.score);
    const max = CONFIG.ui.maxObjectListItems;
    const items = sorted.slice(0, max);

    if (items.length === 0) {
      this.objectListEl.innerHTML = '<li class="empty">No objects detected</li>';
      return;
    }

    this.objectListEl.innerHTML = items.map(d => {
      const cls = (d.class || "").toLowerCase();
      const label = CONFIG.detection.classLabels[cls] || d.class;
      const conf = (d.score * 100).toFixed(0);
      const color = this._listColor(cls);
      return `<li>
        <span class="dot" style="background:${color}"></span>
        <span class="name">${label}</span>
        <span class="conf">${conf}%</span>
      </li>`;
    }).join("");
  }

  _listColor(cls) {
    if (cls === "person") return CONFIG.colors.person;
    if (["car", "bus", "truck", "motorcycle", "bicycle"].includes(cls)) return CONFIG.colors.vehicle;
    if (["dog", "cat"].includes(cls)) return CONFIG.colors.animal;
    if (["chair", "couch", "dining table", "bench"].includes(cls)) return CONFIG.colors.furniture;
    if (["traffic light", "stop sign"].includes(cls)) return CONFIG.colors.traffic;
    return CONFIG.colors.default;
  }

  _setStatus(text, state) {
    this.statusEl.textContent = text;
    this.statusEl.dataset.state = state;
  }
}

// Bootstrap
document.addEventListener("DOMContentLoaded", () => {
  const app = new SmartGlassesApp();
  app.init();
  // Expose for debugging
  window.smartGlassesApp = app;
});
