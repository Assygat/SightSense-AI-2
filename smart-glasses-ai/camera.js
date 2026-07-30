// ============================================================
// camera.js - Webcam / phone camera management
// ============================================================

class CameraManager {
  constructor() {
    this.video = null;
    this.stream = null;
    this.isRunning = false;
    this.width = CONFIG.camera.width;
    this.height = CONFIG.camera.height;
  }

  /**
   * Initialize and start the camera stream.
   * @param {HTMLVideoElement} videoElement
   * @returns {Promise<boolean>}
   */
  async start(videoElement) {
    if (this.isRunning) return true;

    this.video = videoElement;

    const constraints = {
      audio: false,
      video: {
        width: { ideal: this.width },
        height: { ideal: this.height },
        facingMode: { ideal: CONFIG.camera.facingMode },
        frameRate: { ideal: CONFIG.camera.frameRate }
      }
    };

    try {
      this.stream = await navigator.mediaDevices.getUserMedia(constraints);
      this.video.srcObject = this.stream;

      await new Promise((resolve, reject) => {
        this.video.onloadedmetadata = () => {
          this.video.play()
            .then(resolve)
            .catch(reject);
        };
        this.video.onerror = reject;
      });

      // Update actual dimensions
      this.width = this.video.videoWidth || this.width;
      this.height = this.video.videoHeight || this.height;

      this.isRunning = true;
      console.log(`[Camera] Started ${this.width}x${this.height}`);
      return true;
    } catch (err) {
      console.error("[Camera] Failed to start:", err);
      // Fallback: try without facingMode
      try {
        this.stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: true
        });
        this.video.srcObject = this.stream;
        await this.video.play();
        this.width = this.video.videoWidth || 640;
        this.height = this.video.videoHeight || 480;
        this.isRunning = true;
        console.log("[Camera] Started with fallback constraints");
        return true;
      } catch (fallbackErr) {
        console.error("[Camera] Fallback also failed:", fallbackErr);
        throw new Error("Camera access denied or unavailable. Please allow camera permission.");
      }
    }
  }

  stop() {
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
      this.stream = null;
    }
    if (this.video) {
      this.video.srcObject = null;
    }
    this.isRunning = false;
    console.log("[Camera] Stopped");
  }

  getFrameSize() {
    return { width: this.width, height: this.height };
  }

  isActive() {
    return this.isRunning && this.video && !this.video.paused;
  }
}

// Export singleton
const cameraManager = new CameraManager();
