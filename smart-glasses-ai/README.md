# Smart Glasses AI – Vision Assistant Prototype

**Science Fair & Innovation Competition Project**

A complete browser-based simulation of AI-powered smart glasses that help blind and visually impaired people navigate their surroundings in real time.

> **Runs 100% in the browser** – HTML5 · CSS3 · Vanilla JavaScript · TensorFlow.js  
> No Flutter, no Dart, no native mobile frameworks.

---

## Features

### Computer Vision (real-time)
- **Object Detection** – COCO-SSD (TensorFlow.js)
  - People, faces (via landmarks), body pose
  - Cars, buses, motorcycles, bicycles
  - Dogs, cats
  - Chairs, tables, benches
  - Backpacks, bottles, traffic lights, stop signs, etc.
- **Pose Estimation** – MoveNet (TensorFlow.js Pose Detection)
- **Face Landmarks** – MediaPipe Face Mesh (via TF.js) – graceful fallback if unavailable
- Live bounding boxes, confidence scores, pose skeleton, face points drawn on camera feed

### Smart AI Decision Engine
- Distance approximation from bounding-box size
- Direction estimation (left / ahead / right)
- Collision-risk detection
- Priority-based announcements:
  1. Collision risk
  2. Moving vehicles
  3. Stairs / steps (heuristic)
  4. People
  5. Traffic lights & objects

### Voice Guidance
- Web Speech API (Text-to-Speech)
- Anti-spam system (no repeated messages every frame)
- Cooldown + priority override

### Judge Visualization Mode
- Live camera feed with neon-style overlays
- FPS counter, processing time, object count
- AI status indicator
- Detected objects list + latest spoken message
- Futuristic dark HUD interface

---

## Project Structure

```
smart-glasses-ai/
├── index.html      # Main page + CDN model scripts
├── style.css       # Dark futuristic UI
├── config.js       # All tunable constants
├── camera.js       # getUserMedia camera manager
├── detection.js    # COCO-SSD + Pose + Face models
├── overlay.js      # Canvas drawing (boxes, skeleton, landmarks)
├── aiEngine.js     # Priority decision engine
├── speech.js       # TTS + anti-spam
├── app.js          # Main loop & UI controller
└── README.md
```

---

## How to Run

### Option 1 – Local static server (recommended)

```bash
cd smart-glasses-ai
# Python
python -m http.server 8080
# or Node
npx serve .
```

Then open: **http://localhost:8080**

### Option 2 – Any static host
Upload the folder to GitHub Pages, Netlify, Vercel, etc.

> **Important**: Camera access requires a **secure context** (HTTPS or `localhost`).

### Browser permissions
1. Allow **camera** when prompted.
2. Allow **microphone** is not required (TTS only).
3. Best experience: Chrome / Edge / Firefox on desktop or mobile.

---

## Technology Stack

| Layer            | Technology                          |
|------------------|-------------------------------------|
| UI               | HTML5, CSS3, Vanilla JS             |
| Camera           | `navigator.mediaDevices.getUserMedia` |
| Object Detection | TensorFlow.js + COCO-SSD            |
| Pose             | @tensorflow-models/pose-detection (MoveNet) |
| Face             | @tensorflow-models/face-landmarks-detection |
| Speech           | Web Speech API (`speechSynthesis`)  |
| Rendering        | HTML Canvas                         |

All models run **on-device**. No video or images are uploaded.

---

## Usage

1. Open the page and wait for models to load (“All models ready”).
2. Click **▶ Start AI**.
3. Grant camera permission.
4. Point the camera at the environment.
5. Listen to voice guidance through headphones/speakers.
6. Toggle **Voice ON/OFF** as needed.
7. Adjust confidence threshold in **Settings**.

---

## Smart Logic Examples

| Situation                         | Announcement                          |
|-----------------------------------|---------------------------------------|
| Person large in frame             | “Person very close ahead.”            |
| Car medium size, moving toward    | “Car approaching on the left.”        |
| Large obstacle nearby             | “Warning. Obstacle very close ahead.” |
| Traffic light detected            | “Traffic light ahead.”                |
| Dog / cat                         | “Dog on the right.”                   |

Messages are suppressed if the same phrase was spoken recently (anti-spam).

---

## Limitations (Prototype)

- Stairs / crosswalks are **not** native COCO classes; the engine uses heuristics (e.g. bench as proxy for steps). A production system would use a custom-trained model.
- True traffic-light **color** reading requires additional vision logic (not included).
- Distance is an approximation based on relative bounding-box height, not metric depth.
- Performance depends on device GPU/CPU; MoveNet Lightning + SSDLite are chosen for speed.

---

## Science Fair Talking Points

1. **Accessibility impact** – real-time auditory scene description for the visually impaired.
2. **On-device AI** – privacy-preserving (no cloud).
3. **Multi-model fusion** – objects + pose + face in one pipeline.
4. **Human-centered design** – priority system + anti-spam so the user is not overwhelmed.
5. **Judge-friendly visualization** – everything is visible on screen for evaluation.

---

## License

MIT – free to use and modify for educational and competition purposes.

---

Built with ❤️ for science fair & innovation competitions.
