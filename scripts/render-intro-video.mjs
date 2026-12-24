// Deterministic headless-Chrome CDP + FFmpeg video renderer for The Grand Flat intro tour.
// Usage:
//   node scripts/render-intro-video.mjs --preview   (saves keyframe PNGs in scripts/out/preview/)
//   node scripts/render-intro-video.mjs             (renders full 1280x720 30fps MP4 with audio!)

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import net from "node:net";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { TOUR_DURATION, TOUR_FPS } from "../src/desktop/tourTimeline.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "..");
const OUT_DIR = path.join(__dirname, "out");
const PREVIEW_DIR = path.join(OUT_DIR, "preview");
const AUDIO_WAV = path.join(OUT_DIR, "intro-audio.wav");
const TMP_MP4 = path.join(OUT_DIR, "grand-flat-intro.tmp.mp4");
const FINAL_MP4 = path.join(PROJECT_ROOT, "public", "videos", "grand-flat-intro.mp4");

const WIDTH = 1280;
const HEIGHT = 720;
const IS_PREVIEW = process.argv.includes("--preview");

function findChrome() {
  const candidates = [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error("Chrome/Edge executable not found.");
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, "127.0.0.1", () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
    srv.on("error", reject);
  });
}

async function waitForHttp(url, timeoutMs = 20000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok) return res;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

class CdpClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.nextId = 1;
    this.pending = new Map();
    this.ready = new Promise((resolve, reject) => {
      this.ws.addEventListener("open", resolve, { once: true });
      this.ws.addEventListener("error", reject, { once: true });
    });
    this.ws.addEventListener("message", (event) => {
      const msg = JSON.parse(event.data);
      if (msg.method === "Runtime.consoleAPICalled") {
        const text = (msg.params?.args || []).map((a) => a.value ?? a.description ?? "").join(" ");
        if (msg.params?.type === "error" || (msg.params?.type === "warning" && !text.includes("PCFSoftShadowMap"))) {
          console.log(`[chrome:${msg.params.type}] ${text.slice(0, 240)}`);
        }
      } else if (msg.method === "Runtime.exceptionThrown") {
        console.log(`[chrome:exception] ${msg.params?.exceptionDetails?.text} ${msg.params?.exceptionDetails?.exception?.description || ""}`);
      }
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
        else resolve(msg.result);
      }
    });
  }

  async send(method, params = {}) {
    await this.ready;
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  close() {
    try {
      this.ws.close();
    } catch {
      // ignore
    }
  }
}

async function main() {
  const vitePort = await getFreePort();
  const cdpPort = await getFreePort();
  const chromeExe = findChrome();
  const userDataDir = path.join(os.tmpdir(), `grand-flat-chrome-${cdpPort}`);
  fs.mkdirSync(userDataDir, { recursive: true });
  fs.mkdirSync(path.dirname(FINAL_MP4), { recursive: true });

  console.log(`Starting Vite dev server on :${vitePort}...`);
  const viteBin = path.join(PROJECT_ROOT, "node_modules", "vite", "bin", "vite.js");
  const vite = spawn(
    process.execPath,
    [viteBin, "--port", String(vitePort), "--strictPort", "--host", "127.0.0.1"],
    { cwd: PROJECT_ROOT, stdio: ["ignore", "pipe", "pipe"] }
  );
  vite.stdout.on("data", (d) => {
    const s = d.toString();
    if (!s.includes("PCFSoftShadowMap")) process.stdout.write(`[vite] ${s}`);
  });
  vite.stderr.on("data", (d) => {
    const s = d.toString();
    if (!s.includes("PCFSoftShadowMap")) process.stderr.write(`[vite] ${s}`);
  });

  let chrome = null;
  let cdp = null;

  try {
    await waitForHttp(`http://127.0.0.1:${vitePort}/`);
    console.log(`Launching Chrome (${chromeExe}) on CDP :${cdpPort}...`);

    const chromeArgs = [
      "--headless=new",
      `--remote-debugging-port=${cdpPort}`,
      `--user-data-dir=${userDataDir}`,
      "--no-first-run",
      "--no-default-browser-check",
      "--disable-extensions",
      "--disable-gpu-sandbox",
      "--ignore-gpu-blocklist",
      "--enable-webgl",
      "--enable-unsafe-swiftshader",
      "--use-gl=angle",
      "--use-angle=d3d11",
      `--window-size=${WIDTH},${HEIGHT}`,
      "--hide-scrollbars",
      "--disable-background-timer-throttling",
      "--disable-renderer-backgrounding",
      "--disable-dev-shm-usage",
      "about:blank",
    ];
    chrome = spawn(chromeExe, chromeArgs, { stdio: "ignore" });

    await waitForHttp(`http://127.0.0.1:${cdpPort}/json/version`);
    const targetsRes = await fetch(`http://127.0.0.1:${cdpPort}/json/list`);
    const targets = await targetsRes.json();
    const pageTarget = targets.find((t) => t.type === "page") || targets[0];
    if (!pageTarget?.webSocketDebuggerUrl) {
      throw new Error("Could not find page target WebSocket URL.");
    }

    cdp = new CdpClient(pageTarget.webSocketDebuggerUrl);
    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: WIDTH,
      height: HEIGHT,
      deviceScaleFactor: 1,
      mobile: false,
    });

    const appUrl = `http://127.0.0.1:${vitePort}/?capture=1`;
    console.log(`Navigating to ${appUrl}...`);
    await cdp.send("Page.navigate", { url: appUrl });

    // Wait for TourCaptureDirector to finish loading flat.glb and flag ready
    const deadline = Date.now() + 45000;
    let isReady = false;
    while (Date.now() < deadline) {
      const check = await cdp.send("Runtime.evaluate", {
        expression: "Boolean(window.__TOUR_CAPTURE__ && window.__TOUR_CAPTURE__.ready)",
        returnByValue: true,
      });
      if (check?.result?.value === true) {
        isReady = true;
        break;
      }
      await new Promise((r) => setTimeout(r, 300));
    }
    if (!isReady) {
      const errs = await cdp.send("Runtime.evaluate", {
        expression: "document.body.innerText.slice(0, 400)",
        returnByValue: true,
      });
      throw new Error(`TourCaptureDirector did not become ready in time. Body: ${errs?.result?.value}`);
    }

    // Give fonts/GL shaders one extra settle moment
    await new Promise((r) => setTimeout(r, 500));

    if (IS_PREVIEW) {
      fs.mkdirSync(PREVIEW_DIR, { recursive: true });
      const sampleTimes = [
        [1.5, "01_exterior_morning"],
        [5.8, "02_features_ceiling_off"],
        [11.8, "03_top_view_staged"],
        [15.4, "04_interior_entry"],
        [19.6, "05_walls_midnight"],
        [21.4, "06_floor_calacatta"],
        [23.1, "07_floor_walnut"],
        [26.9, "08_lighting_golden_dusk"],
        [28.8, "09_aerial_pullout"],
        [31.5, "10_end_frame_match_ss1"],
      ];
      for (const [t, label] of sampleTimes) {
        await cdp.send("Runtime.evaluate", {
          expression: `window.__TOUR_CAPTURE__.seek(${t})`,
          awaitPromise: true,
          returnByValue: true,
        });
        const shot = await cdp.send("Page.captureScreenshot", { format: "png" });
        const outFile = path.join(PREVIEW_DIR, `${label}.png`);
        fs.writeFileSync(outFile, Buffer.from(shot.data, "base64"));
        console.log(`Preview saved: ${outFile}`);
      }
      return;
    }

    // Full video render straight into FFmpeg stdin!
    if (!fs.existsSync(AUDIO_WAV)) {
      throw new Error(`Missing audio track ${AUDIO_WAV}. Run node scripts/generate-audio.mjs first.`);
    }

    const totalFrames = Math.round(TOUR_DURATION * TOUR_FPS);
    console.log(`Rendering ${totalFrames} frames (${WIDTH}x${HEIGHT} @ ${TOUR_FPS}fps = ${TOUR_DURATION}s)...`);

    const ffmpegArgs = [
      "-y",
      "-f", "image2pipe",
      "-vcodec", "mjpeg",
      "-r", String(TOUR_FPS),
      "-i", "-",
      "-i", AUDIO_WAV,
      "-af", "aecho=0.8:0.88:42|68:0.18|0.12,equalizer=f=180:t=q:w=1.2:g=1.4,equalizer=f=6500:t=q:w=1.4:g=1.2,loudnorm=I=-15:TP=-1.5:LRA=11",
      "-c:v", "libx264",
      "-preset", "medium",
      "-crf", "18",
      "-pix_fmt", "yuv420p",
      "-profile:v", "high",
      "-level", "4.1",
      "-movflags", "+faststart",
      "-c:a", "aac",
      "-b:a", "192k",
      "-ar", "48000",
      "-shortest",
      TMP_MP4,
    ];
    const ffmpeg = spawn("ffmpeg", ffmpegArgs, { stdio: ["pipe", "ignore", "pipe"] });
    let ffmpegErr = "";
    ffmpeg.stderr.on("data", (d) => {
      ffmpegErr += d.toString();
    });

    const t0 = Date.now();
    for (let f = 0; f < totalFrames; f += 1) {
      const t = f / TOUR_FPS;
      await cdp.send("Runtime.evaluate", {
        expression: `window.__TOUR_CAPTURE__.seek(${t.toFixed(4)})`,
        awaitPromise: true,
        returnByValue: true,
      });
      const shot = await cdp.send("Page.captureScreenshot", {
        format: "jpeg",
        quality: 93,
      });
      const imgBuf = Buffer.from(shot.data, "base64");
      if (!ffmpeg.stdin.write(imgBuf)) {
        await new Promise((r) => ffmpeg.stdin.once("drain", r));
      }
      if ((f + 1) % 48 === 0 || f === totalFrames - 1) {
        const elapsed = (Date.now() - t0) / 1000;
        const fpsActual = (f + 1) / elapsed;
        const eta = ((totalFrames - f - 1) / Math.max(0.01, fpsActual)).toFixed(0);
        console.log(`Frame ${f + 1}/${totalFrames} (${((f + 1) / totalFrames * 100).toFixed(1)}%) - ${fpsActual.toFixed(2)} fps - ETA ${eta}s`);
      }
    }

    ffmpeg.stdin.end();
    await new Promise((resolve, reject) => {
      ffmpeg.on("close", (code) => {
        if (code === 0) resolve();
        else reject(new Error(`FFmpeg exited ${code}\n${ffmpegErr.slice(-1500)}`));
      });
    });

    fs.copyFileSync(TMP_MP4, FINAL_MP4);
    try { fs.unlinkSync(TMP_MP4); } catch { /* ignore */ }
    const stat = fs.statSync(FINAL_MP4);
    console.log(`SUCCESS! Wrote ${FINAL_MP4} (${(stat.size / 1024 / 1024).toFixed(2)} MB)`);
  } finally {
    cdp?.close();
    if (chrome) {
      try { chrome.kill("SIGKILL"); } catch { /* ignore */ }
    }
    if (vite) {
      try { vite.kill("SIGKILL"); } catch { /* ignore */ }
    }
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch { /* ignore */ }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
