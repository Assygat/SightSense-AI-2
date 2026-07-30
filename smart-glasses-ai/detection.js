// ============================================================
// detection.js - TensorFlow.js COCO-SSD + optional Pose/Face
// ============================================================

class DetectionEngine {
  constructor() {
    this.cocoModel = null;
    this.poseDetector = null;
    this.faceDetector = null;
    this.ready = false;
    this.loading = false;
    this.usePose = true;
    this.useFace = true;
    this.lastProcessTime = 0;
  }

  /**
   * Load all models. Call once at startup.
   */
  async loadModels(onProgress) {
    if (this.ready || this.loading) return;
    this.loading = true;

    try {
      // Ensure TF.js backend
      if (typeof tf !== "undefined") {
        await tf.ready();
        console.log("[Detection] TF.js backend:", tf.getBackend());
      }

      if (onProgress) onProgress("Loading object detection (COCO-SSD)...");
      // cocoSsd is global from script tag
      this.cocoModel = await cocoSsd.load({
        base: "lite_mobilenet_v2"
      });
      console.log("[Detection] COCO-SSD loaded");

      // Pose detection via TensorFlow.js pose-detection
      if (typeof poseDetection !== "undefined" && this.usePose) {
        try {
          if (onProgress) onProgress("Loading pose detection...");
          const model = poseDetection.SupportedModels.MoveNet;
          const detectorConfig = {
            modelType: poseDetection.movenet.modelType.SINGLEPOSE_LIGHTNING
          };
          this.poseDetector = await poseDetection.createDetector(model, detectorConfig);
          console.log("[Detection] MoveNet Pose loaded");
        } catch (e) {
          console.warn("[Detection] Pose model failed, continuing without it:", e);
          this.poseDetector = null;
        }
      }

      // Face detection (MediaPipe or TF.js face-landmarks if available)
      // We use a lightweight approach: if @tensorflow-models/face-landmarks-detection is present
      if (typeof faceLandmarksDetection !== "undefined" && this.useFace) {
        try {
          if (onProgress) onProgress("Loading face landmarks...");
          const model = faceLandmarksDetection.SupportedModels.MediaPipeFaceMesh;
          const detectorConfig = {
            runtime: "tfjs",
            refineLandmarks: false,
            maxFaces: 2
          };
          this.faceDetector = await faceLandmarksDetection.createDetector(model, detectorConfig);
          console.log("[Detection] Face Mesh loaded");
        } catch (e) {
          console.warn("[Detection] Face model failed, continuing without it:", e);
          this.faceDetector = null;
        }
      }

      this.ready = true;
      this.loading = false;
      if (onProgress) onProgress("All models ready");
      console.log("[Detection] Engine ready");
    } catch (err) {
      this.loading = false;
      console.error("[Detection] Model load error:", err);
      throw err;
    }
  }

  /**
   * Run detection on a video frame / canvas / image.
   * @param {HTMLVideoElement|HTMLCanvasElement|HTMLImageElement} source
   * @returns {Promise<{detections, poses, faces, processTimeMs}>}
   */
  async detect(source) {
    if (!this.ready || !this.cocoModel) {
      return { detections: [], poses: [], faces: [], processTimeMs: 0 };
    }

    const t0 = performance.now();

    // Object detection
    let rawDetections = [];
    try {
      rawDetections = await this.cocoModel.detect(source, CONFIG.detection.cocoSsd.maxDetections);
    } catch (e) {
      console.warn("[Detection] COCO detect error:", e);
    }

    // Filter relevant classes & threshold
    const detections = rawDetections
      .filter(d => {
        const cls = (d.class || "").toLowerCase();
        return (
          d.score >= CONFIG.detection.cocoSsd.scoreThreshold &&
          (CONFIG.detection.relevantClasses.includes(cls) || true) // keep most for demo
        );
      })
      .map(d => ({
        class: d.class,
        score: d.score,
        bbox: d.bbox // [x, y, width, height]
      }));

    // Pose
    let poses = [];
    if (this.poseDetector) {
      try {
        const poseResults = await this.poseDetector.estimatePoses(source, {
          flipHorizontal: false,
          maxPoses: 2
        });
        poses = poseResults.map(p => ({
          keypoints: p.keypoints.map(kp => ({
            x: kp.x,
            y: kp.y,
            score: kp.score,
            name: kp.name
          })),
          score: p.score
        }));
      } catch (e) {
        // silent
      }
    }

    // Face landmarks
    let faces = [];
    if (this.faceDetector) {
      try {
        const faceResults = await this.faceDetector.estimateFaces(source, {
          flipHorizontal: false
        });
        faces = faceResults.map(f => {
          // Normalize different runtime outputs
          let keypoints = [];
          if (f.keypoints) {
            keypoints = f.keypoints.map(kp => ({ x: kp.x, y: kp.y }));
          } else if (f.scaledMesh) {
            keypoints = f.scaledMesh.map(p => ({ x: p[0], y: p[1] }));
          }
          return {
            keypoints,
            box: f.box || null
          };
        });
      } catch (e) {
        // silent
      }
    }

    const processTimeMs = performance.now() - t0;
    this.lastProcessTime = processTimeMs;

    return { detections, poses, faces, processTimeMs };
  }

  isReady() {
    return this.ready;
  }
}

const detectionEngine = new DetectionEngine();
