// Background cleaner for product photos. Runs entirely in the browser: no server, no upload of the original.
// Model: BiRefNet_lite (MIT) through Transformers.js (Apache-2.0). First use downloads ~115 MB, then the browser caches it.
// The garment's own pixels are never edited (no colour, light or retouch changes): only the background is replaced.
const TJS = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2";
// GPU path: BiRefNet_lite (MIT), best edges. CPU path: ormbg (Apache-2.0, int8, 44 MB): BiRefNet runs out of WASM memory.
const MODEL_GPU = "onnx-community/BiRefNet_lite-ONNX";
const MODEL_CPU = "onnx-community/ormbg-ONNX";

let ready = null, forceWasm = false;
function load(onStatus) {
  if (!ready) {
    ready = (async () => {
      onStatus?.("Loading the background tool (first time only, up to 115 MB)…");
      const { AutoModel, RawImage, Tensor, env } = await import(TJS);
      env.allowLocalModels = false;
      // BiRefNet needs 17 storage buffers per shader; GPUs with fewer use the CPU (WASM) path
      const ad = !forceWasm && navigator.gpu ? await navigator.gpu.requestAdapter().catch(() => null) : null;
      const gpu = !!ad && (ad.limits?.maxStorageBuffersPerShaderStage || 0) > 16;
      const model = gpu
        ? await AutoModel.from_pretrained(MODEL_GPU, { device: "webgpu", dtype: "fp16" })
        : await AutoModel.from_pretrained(MODEL_CPU, { device: "wasm", dtype: "q8" });
      return { model, RawImage, Tensor, gpu, size: 1024 };
    })().catch((e) => { ready = null; throw e; });
  }
  return ready;
}

// some GPUs cannot run this model (WebGPU limits): fall back to the CPU (WASM) once, for the rest of the session
// CHW float32, resized to the model's square input
function tensorFrom(photo, m) {
  const S = m.size, c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(photo, 0, 0, S, S);
  const d = g.getImageData(0, 0, S, S).data, n = S * S, f = new Float32Array(3 * n);
  // BiRefNet: ImageNet mean/std. ormbg: plain 0..1 (its preprocessor_config has do_normalize false)
  const mean = m.gpu ? [0.485, 0.456, 0.406] : [0, 0, 0], std = m.gpu ? [0.229, 0.224, 0.225] : [1, 1, 1];
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) f[k * n + i] = (d[i * 4 + k] / 255 - mean[k]) / std[k];
  return new m.Tensor("float32", f, [1, 3, S, S]);
}
async function run(photo, m) {
  const name = m.model.sessions?.model?.inputNames?.[0] || (m.gpu ? "input_image" : "input");
  const out = await m.model({ [name]: tensorFrom(photo, m) });
  let t = Object.values(out)[0];
  // BiRefNet returns logits, ormbg returns probabilities already
  if (m.gpu) t = t.sigmoid();
  return t;
}
async function infer(photo, onStatus) {
  let m = await load(onStatus);
  try { return { t: await run(photo, m), m }; }
  catch (e) {
    if (!m.gpu) throw e;
    forceWasm = true; ready = null;
    onStatus?.("Switching to the compatible mode…");
    m = await load(onStatus);
    return { t: await run(photo, m), m };
  }
}

function toCanvas(img, maxSide) {
  const k = Math.min(1, maxSide / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height));
  const c = document.createElement("canvas");
  c.width = Math.round((img.naturalWidth || img.width) * k);
  c.height = Math.round((img.naturalHeight || img.height) * k);
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  return c;
}

export async function loadImage(src) {
  const url = src instanceof Blob ? URL.createObjectURL(src) : src;
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.src = url;
  await img.decode();
  return img;
}

/** Cut the item out. Returns a canvas of the photo with a transparent background, cropped to the item. */
export async function cutout(src, { onStatus, maxSide = 2400 } = {}) {
  onStatus?.("Removing the background…");
  const img = src instanceof HTMLImageElement ? src : await loadImage(src);
  const photo = toCanvas(img, maxSide);
  const { t, m: mm } = await infer(photo, onStatus);
  const mask = await mm.RawImage.fromTensor(t[0].mul(255).to("uint8")).resize(photo.width, photo.height);

  const ctx = photo.getContext("2d");
  const px = ctx.getImageData(0, 0, photo.width, photo.height);
  const m = mask.data, d = px.data, ch = mask.channels || 1;
  let x0 = photo.width, y0 = photo.height, x1 = -1, y1 = -1;
  for (let i = 0, p = 0; p < m.length; i += 4, p += ch) {
    // tighten the matte a little: kills the faint halo of the old backdrop, keeps soft edges
    let a = (m[p] - 18) * 1.12;
    a = a < 0 ? 0 : a > 255 ? 255 : a;
    d[i + 3] = a;
    if (a > 40) {
      const q = i >> 2, x = q % photo.width, y = (q / photo.width) | 0;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
  }
  if (x1 < 0) throw new Error("No item was found in this photo");
  ctx.putImageData(px, 0, 0);
  const out = document.createElement("canvas");
  out.width = x1 - x0 + 1; out.height = y1 - y0 + 1;
  out.getContext("2d").drawImage(photo, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
  return out;
}

/** Place a cut-out on the shop's clean studio backdrop: 4:5, centred, soft floor shadow. */
export function compose(cut, { bg = "#F4F1EC", ratio = 4 / 5, fill = 0.86, minW = 1200 } = {}) {
  // size: never shrink the item; the frame grows around it
  let H = Math.max(Math.round(cut.height / fill), Math.round(cut.width / fill / ratio), Math.round(minW / ratio));
  let W = Math.round(H * ratio);
  const s = Math.min((H * fill) / cut.height, (W * fill) / cut.width);
  const w = cut.width * s, h = cut.height * s;
  const x = (W - w) / 2, y = (H - h) / 2 + H * 0.02;

  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(W / 2, H * 0.42, 0, W / 2, H * 0.5, H * 0.75);
  grad.addColorStop(0, shade(bg, 6)); grad.addColorStop(1, shade(bg, -6));
  g.fillStyle = grad; g.fillRect(0, 0, W, H);

  // contact shadow under the item
  const sh = g.createRadialGradient(W / 2, y + h, 0, W / 2, y + h, w * 0.5);
  sh.addColorStop(0, "rgba(40,32,24,.20)"); sh.addColorStop(1, "rgba(40,32,24,0)");
  g.save(); g.translate(W / 2, y + h); g.scale(1, 0.09); g.translate(-W / 2, -(y + h));
  g.fillStyle = sh; g.fillRect(0, y + h - w * 0.5, W, w); g.restore();

  g.imageSmoothingQuality = "high";
  g.drawImage(cut, x, y, w, h);
  return c;
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, v + amt));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

export const toBlob = (canvas, type = "image/webp", q = 0.92) => new Promise((r) => canvas.toBlob(r, type, q));

/** One call for the admin: photo in, clean product shot out. */
export async function cleanPhoto(src, opts = {}) {
  const cut = await cutout(src, opts);
  return compose(cut, opts);
}
