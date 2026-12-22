import * as THREE from "three";

/* ------------------------------------------------------------------ */
/*  Procedural texture library – every surface in the station gets a   */
/*  real-world material (brick, granite, slate, tile …) instead of a   */
/*  flat colour.  Heights are converted to normal maps for depth.      */
/* ------------------------------------------------------------------ */

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Ctx = CanvasRenderingContext2D;
function mk(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d", { willReadFrequently: true })!];
}

function speckle(ctx: Ctx, w: number, h: number, amount: number, r: () => number, light = true) {
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (r() - 0.5) * amount;
    d[i] = Math.max(0, Math.min(255, d[i] + n));
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + (light ? n : n * 0.8)));
  }
  ctx.putImageData(img, 0, 0);
}

export function heightToNormal(src: HTMLCanvasElement, strength = 2): HTMLCanvasElement {
  const w = src.width,
    h = src.height;
  const sctx = src.getContext("2d")!;
  const sd = sctx.getImageData(0, 0, w, h).data;
  const [c, ctx] = mk(w, h);
  const out = ctx.createImageData(w, h);
  const g = (x: number, y: number) => sd[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (g(x + 1, y - 1) + 2 * g(x + 1, y) + g(x + 1, y + 1)) - (g(x - 1, y - 1) + 2 * g(x - 1, y) + g(x - 1, y + 1));
      const dy = (g(x - 1, y + 1) + 2 * g(x, y + 1) + g(x + 1, y + 1)) - (g(x - 1, y - 1) + 2 * g(x, y - 1) + g(x + 1, y - 1));
      let nx = -dx * strength,
        ny = dy * strength,
        nz = 1;
      const l = Math.hypot(nx, ny, nz);
      nx /= l;
      ny /= l;
      nz /= l;
      const i = (y * w + x) * 4;
      out.data[i] = (nx * 0.5 + 0.5) * 255;
      out.data[i + 1] = (ny * 0.5 + 0.5) * 255;
      out.data[i + 2] = (nz * 0.5 + 0.5) * 255;
      out.data[i + 3] = 255;
    }
  }
  ctx.putImageData(out, 0, 0);
  return c;
}

export interface TexSet {
  map: THREE.CanvasTexture;
  normal?: THREE.CanvasTexture;
  rough?: THREE.CanvasTexture;
  emissive?: THREE.CanvasTexture;
  tw: number; // tile size in metres (x)
  th: number; // tile size in metres (y)
}

function tex(c: HTMLCanvasElement, tw: number, th: number, srgb = true): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / tw, 1 / th);
  t.anisotropy = 8;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.needsUpdate = true;
  return t;
}

function pack(
  color: HTMLCanvasElement,
  tw: number,
  th: number,
  height?: HTMLCanvasElement,
  nStrength = 2,
  rough?: HTMLCanvasElement,
  emissive?: HTMLCanvasElement
): TexSet {
  return {
    map: tex(color, tw, th),
    normal: height ? tex(heightToNormal(height, nStrength), tw, th, false) : undefined,
    rough: rough ? tex(rough, tw, th, false) : undefined,
    emissive: emissive ? tex(emissive, tw, th) : undefined,
    tw,
    th,
  };
}

const gens: Record<string, () => TexSet> = {
  /* ---------- Tokyo-Station red brick, running bond ---------- */
  brick() {
    const S = 512,
      r = rng(11);
    const [c, x] = mk(S, S);
    const [hc, hx] = mk(S, S);
    x.fillStyle = "#b8a995";
    x.fillRect(0, 0, S, S);
    hx.fillStyle = "#000";
    hx.fillRect(0, 0, S, S);
    const rows = 12,
      cols = 4,
      bh = S / rows,
      bw = S / cols,
      j = 3;
    for (let row = 0; row < rows; row++) {
      for (let col = -1; col < cols + 1; col++) {
        const ox = (row % 2) * bw * 0.5;
        const px = col * bw + ox,
          py = row * bh;
        const hue = 6 + r() * 12,
          sat = 38 + r() * 18,
          l = 25 + r() * 13;
        x.fillStyle = `hsl(${hue},${sat}%,${l}%)`;
        x.fillRect(px + j / 2, py + j / 2, bw - j, bh - j);
        // burnt (darker) bricks
        if (r() < 0.12) {
          x.fillStyle = "rgba(30,10,10,0.35)";
          x.fillRect(px + j / 2, py + j / 2, bw - j, bh - j);
        }
        const g = 140 + r() * 80;
        hx.fillStyle = `rgb(${g},${g},${g})`;
        hx.fillRect(px + j / 2, py + j / 2, bw - j, bh - j);
      }
    }
    speckle(x, S, S, 26, r);
    speckle(hx, S, S, 40, r);
    return pack(c, 0.9, 0.9, hc, 4);
  },

  /* ---------- Pale granite / sandstone bands ---------- */
  stone() {
    const S = 512,
      r = rng(21);
    const [c, x] = mk(S, S);
    const [hc, hx] = mk(S, S);
    x.fillStyle = "#d8d1c2";
    x.fillRect(0, 0, S, S);
    hx.fillStyle = "#c0c0c0";
    hx.fillRect(0, 0, S, S);
    speckle(x, S, S, 38, r);
    for (let i = 0; i < 2000; i++) {
      x.fillStyle = `rgba(${90 + r() * 80},${85 + r() * 70},${75 + r() * 60},0.25)`;
      x.fillRect(r() * S, r() * S, 1 + r() * 2, 1 + r() * 2);
    }
    x.strokeStyle = "#8d8575";
    hx.strokeStyle = "#000";
    x.lineWidth = hx.lineWidth = 3;
    for (let i = 0; i < 2; i++) {
      const y = (i * S) / 2;
      x.beginPath();
      x.moveTo(0, y);
      x.lineTo(S, y);
      x.stroke();
      hx.beginPath();
      hx.moveTo(0, y);
      hx.lineTo(S, y);
      hx.stroke();
      const off = i % 2 ? S * 0.25 : S * 0.75;
      x.beginPath();
      x.moveTo(off, y);
      x.lineTo(off, y + S / 2);
      x.stroke();
      hx.beginPath();
      hx.moveTo(off, y);
      hx.lineTo(off, y + S / 2);
      hx.stroke();
    }
    speckle(hx, S, S, 50, r);
    return pack(c, 1, 1, hc, 2.5);
  },

  /* ---------- Slate roof (natural scale pattern) ---------- */
  slate() {
    const S = 512,
      r = rng(31);
    const [c, x] = mk(S, S);
    const [hc, hx] = mk(S, S);
    x.fillStyle = "#20252b";
    x.fillRect(0, 0, S, S);
    hx.fillStyle = "#000";
    hx.fillRect(0, 0, S, S);
    const rows = 16,
      cols = 12,
      rh = S / rows,
      cw = S / cols;
    for (let row = 0; row < rows; row++) {
      for (let col = -1; col < cols + 1; col++) {
        const px = col * cw + (row % 2) * cw * 0.5,
          py = row * rh;
        const l = 17 + r() * 12;
        const g = x.createLinearGradient(0, py, 0, py + rh * 1.6);
        g.addColorStop(0, `hsl(210,12%,${l + 5}%)`);
        g.addColorStop(1, `hsl(215,14%,${l - 5}%)`);
        x.fillStyle = g;
        x.fillRect(px + 1, py, cw - 2, rh * 1.6);
        const hg = hx.createLinearGradient(0, py, 0, py + rh * 1.6);
        hg.addColorStop(0, "#fff");
        hg.addColorStop(1, "#333");
        hx.fillStyle = hg;
        hx.fillRect(px + 1, py, cw - 2, rh * 1.6);
      }
    }
    speckle(x, S, S, 14, r);
    return pack(c, 1.2, 1.2, hc, 3);
  },

  /* ---------- Oxidised copper (dome roofs) ---------- */
  copper() {
    const S = 512,
      r = rng(41);
    const [c, x] = mk(S, S);
    const [hc, hx] = mk(S, S);
    x.fillStyle = "#4f9a86";
    x.fillRect(0, 0, S, S);
    hx.fillStyle = "#888";
    hx.fillRect(0, 0, S, S);
    for (let i = 0; i < 90; i++) {
      x.fillStyle = `rgba(${40 + r() * 60},${110 + r() * 60},${95 + r() * 50},0.18)`;
      x.fillRect(r() * S, r() * S, 3 + r() * 10, 40 + r() * 220);
    }
    for (let i = 0; i < 6; i++) {
      const px = (i * S) / 6;
      x.fillStyle = "#2f6a5a";
      x.fillRect(px, 0, 4, S);
      hx.fillStyle = "#fff";
      hx.fillRect(px, 0, 5, S);
    }
    for (let k = 0; k < 6; k++) {
      x.fillStyle = "rgba(30,70,60,0.4)";
      x.fillRect(0, (k * S) / 6 + r() * 20, S, 2);
    }
    speckle(x, S, S, 24, r);
    speckle(hx, S, S, 30, r);
    return pack(c, 1.2, 1.2, hc, 3);
  },

  /* ---------- Polished marble with veining ---------- */
  marble() {
    const S = 1024,
      r = rng(51);
    const [c, x] = mk(S, S);
    const [rc, rx] = mk(S, S);
    x.fillStyle = "#ece6da";
    x.fillRect(0, 0, S, S);
    for (let q = 0; q < 4; q++) {
      const qx = (q % 2) * (S / 2),
        qy = Math.floor(q / 2) * (S / 2);
      const tone = 0.94 + r() * 0.06;
      x.fillStyle = `rgba(${230 * tone},${222 * tone},${208 * tone},1)`;
      x.fillRect(qx, qy, S / 2, S / 2);
      for (let v = 0; v < 9; v++) {
        x.strokeStyle = `rgba(${120 + r() * 40},${115 + r() * 40},${105 + r() * 40},${0.1 + r() * 0.2})`;
        x.lineWidth = 0.6 + r() * 2.2;
        x.beginPath();
        let px = qx + r() * (S / 2),
          py = qy;
        x.moveTo(px, py);
        for (let k = 0; k < 8; k++) {
          px += (r() - 0.5) * 90;
          py += (S / 2) / 8;
          x.lineTo(px, py);
        }
        x.stroke();
      }
    }
    x.strokeStyle = "#a9a193";
    x.lineWidth = 2;
    x.strokeRect(0, 0, S, S);
    x.beginPath();
    x.moveTo(S / 2, 0);
    x.lineTo(S / 2, S);
    x.moveTo(0, S / 2);
    x.lineTo(S, S / 2);
    x.stroke();
    speckle(x, S, S, 8, r);
    rx.fillStyle = "#3a3a3a";
    rx.fillRect(0, 0, S, S);
    rx.fillStyle = "#c0c0c0";
    rx.fillRect(0, 0, 3, S);
    rx.fillRect(0, 0, S, 3);
    rx.fillRect(S / 2, 0, 3, S);
    rx.fillRect(0, S / 2, S, 3);
    return pack(c, 2, 2, undefined, 1, rc);
  },

  /* ---------- Concourse porcelain tile (600 mm) ---------- */
  floorTile() {
    const S = 1024,
      r = rng(61);
    const [c, x] = mk(S, S);
    const [hc, hx] = mk(S, S);
    const [rc, rx] = mk(S, S);
    const n = 4,
      t = S / n;
    hx.fillStyle = "#000";
    hx.fillRect(0, 0, S, S);
    rx.fillStyle = "#777";
    rx.fillRect(0, 0, S, S);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const l = 70 + r() * 6;
        x.fillStyle = `hsl(38,${9 + r() * 5}%,${l}%)`;
        x.fillRect(i * t + 2, j * t + 2, t - 4, t - 4);
        for (let k = 0; k < 220; k++) {
          x.fillStyle = `rgba(${r() < 0.5 ? "255,255,255" : "90,80,70"},0.14)`;
          x.fillRect(i * t + r() * t, j * t + r() * t, 2 + r() * 3, 2 + r() * 3);
        }
        hx.fillStyle = "#bbb";
        hx.fillRect(i * t + 3, j * t + 3, t - 6, t - 6);
        rx.fillStyle = `rgb(${60 + r() * 25},${60 + r() * 25},${60 + r() * 25})`;
        rx.fillRect(i * t + 3, j * t + 3, t - 6, t - 6);
      }
    x.fillStyle = "#8f887c";
    for (let i = 0; i <= n; i++) {
      x.fillRect(i * t - 2, 0, 4, S);
      x.fillRect(0, i * t - 2, S, 4);
    }
    speckle(x, S, S, 7, r);
    return pack(c, 2.4, 2.4, hc, 2, rc);
  },

  granite() {
    const S = 512,
      r = rng(71);
    const [c, x] = mk(S, S);
    const [rc, rx] = mk(S, S);
    x.fillStyle = "#4b4b50";
    x.fillRect(0, 0, S, S);
    for (let i = 0; i < 6000; i++) {
      const k = r();
      x.fillStyle = k < 0.4 ? "rgba(20,20,22,.5)" : k < 0.7 ? "rgba(200,200,205,.35)" : "rgba(130,110,110,.35)";
      x.fillRect(r() * S, r() * S, 1 + r() * 3, 1 + r() * 3);
    }
    x.strokeStyle = "#222";
    x.lineWidth = 2;
    x.strokeRect(0, 0, S, S);
    rx.fillStyle = "#333";
    rx.fillRect(0, 0, S, S);
    return pack(c, 1.2, 1.2, undefined, 1, rc);
  },

  terrazzo() {
    const S = 512,
      r = rng(81);
    const [c, x] = mk(S, S);
    const [rc, rx] = mk(S, S);
    x.fillStyle = "#d9cfbf";
    x.fillRect(0, 0, S, S);
    const cols = ["#9a8f80", "#f2ebe0", "#b8a58c", "#6f655a", "#c9b79c", "#8d7d68"];
    for (let i = 0; i < 1500; i++) {
      x.fillStyle = cols[Math.floor(r() * cols.length)];
      x.beginPath();
      const px = r() * S,
        py = r() * S,
        s = 2 + r() * 7;
      x.moveTo(px, py);
      x.lineTo(px + s, py + r() * s * 0.5);
      x.lineTo(px + s * 0.6, py + s);
      x.closePath();
      x.fill();
    }
    x.fillStyle = "#7d7366";
    x.fillRect(0, 0, S, 2);
    x.fillRect(0, 0, 2, S);
    rx.fillStyle = "#555";
    rx.fillRect(0, 0, S, S);
    return pack(c, 1.5, 1.5, undefined, 1, rc);
  },

  platformTile() {
    const S = 512,
      r = rng(91);
    const [c, x] = mk(S, S);
    const [hc, hx] = mk(S, S);
    const n = 4,
      t = S / n;
    hx.fillStyle = "#000";
    hx.fillRect(0, 0, S, S);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const l = 62 + r() * 6;
        x.fillStyle = `hsl(210,4%,${l}%)`;
        x.fillRect(i * t + 1.5, j * t + 1.5, t - 3, t - 3);
        hx.fillStyle = "#aaa";
        hx.fillRect(i * t + 2, j * t + 2, t - 4, t - 4);
      }
    x.fillStyle = "#6f7276";
    for (let i = 0; i <= n; i++) {
      x.fillRect(i * t - 1.5, 0, 3, S);
      x.fillRect(0, i * t - 1.5, S, 3);
    }
    speckle(x, S, S, 18, r);
    return pack(c, 1.2, 1.2, hc, 2);
  },

  /* ---------- Yellow tactile paving ---------- */
  tactile() {
    const S = 256,
      r = rng(101);
    const [c, x] = mk(S, S);
    const [hc, hx] = mk(S, S);
    x.fillStyle = "#e8b900";
    x.fillRect(0, 0, S, S);
    hx.fillStyle = "#000";
    hx.fillRect(0, 0, S, S);
    const n = 6,
      t = S / n;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const cx = i * t + t / 2,
          cy = j * t + t / 2;
        const g = x.createRadialGradient(cx - 3, cy - 3, 1, cx, cy, t * 0.36);
        g.addColorStop(0, "#ffe35a");
        g.addColorStop(1, "#b88c00");
        x.fillStyle = g;
        x.beginPath();
        x.arc(cx, cy, t * 0.34, 0, 7);
        x.fill();
        const hg = hx.createRadialGradient(cx, cy, 0, cx, cy, t * 0.36);
        hg.addColorStop(0, "#fff");
        hg.addColorStop(1, "#000");
        hx.fillStyle = hg;
        hx.beginPath();
        hx.arc(cx, cy, t * 0.36, 0, 7);
        hx.fill();
      }
    speckle(x, S, S, 22, r);
    return pack(c, 0.3, 0.3, hc, 5);
  },

  concrete() {
    const S = 512,
      r = rng(111);
    const [c, x] = mk(S, S);
    const [hc, hx] = mk(S, S);
    x.fillStyle = "#9b9a95";
    x.fillRect(0, 0, S, S);
    hx.fillStyle = "#999";
    hx.fillRect(0, 0, S, S);
    for (let i = 0; i < 40; i++) {
      x.fillStyle = `rgba(${r() < 0.5 ? 255 : 60},${r() < 0.5 ? 255 : 60},${r() < 0.5 ? 255 : 60},0.05)`;
      x.fillRect(r() * S, r() * S, 40 + r() * 120, 40 + r() * 120);
    }
    x.fillStyle = "rgba(60,60,58,.55)";
    x.fillRect(0, 0, S, 2);
    x.fillRect(0, S / 2, S, 2);
    x.fillRect(0, 0, 2, S);
    hx.fillStyle = "#000";
    hx.fillRect(0, 0, S, 2);
    hx.fillRect(0, S / 2, S, 2);
    hx.fillRect(0, 0, 2, S);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 2; j++) {
        x.fillStyle = "rgba(50,50,48,.6)";
        x.beginPath();
        x.arc(i * (S / 4) + S / 8, j * (S / 2) + S / 4, 4, 0, 7);
        x.fill();
      }
    speckle(x, S, S, 30, r);
    speckle(hx, S, S, 60, r);
    return pack(c, 2, 2, hc, 1.5);
  },

  plaster() {
    const S = 256,
      r = rng(121);
    const [c, x] = mk(S, S);
    const [hc, hx] = mk(S, S);
    x.fillStyle = "#eae6dd";
    x.fillRect(0, 0, S, S);
    hx.fillStyle = "#888";
    hx.fillRect(0, 0, S, S);
    speckle(x, S, S, 10, r);
    speckle(hx, S, S, 60, r);
    return pack(c, 2, 2, hc, 0.8);
  },

  wallTile() {
    const S = 512,
      r = rng(131);
    const [c, x] = mk(S, S);
    const [hc, hx] = mk(S, S);
    const [rc, rx] = mk(S, S);
    const n = 4,
      t = S / n;
    hx.fillStyle = "#000";
    hx.fillRect(0, 0, S, S);
    rx.fillStyle = "#666";
    rx.fillRect(0, 0, S, S);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const l = 84 + r() * 4;
        const g = x.createLinearGradient(i * t, j * t, i * t + t, j * t + t);
        g.addColorStop(0, `hsl(40,6%,${l + 3}%)`);
        g.addColorStop(1, `hsl(40,6%,${l - 3}%)`);
        x.fillStyle = g;
        x.fillRect(i * t + 2, j * t + 2, t - 4, t - 4);
        hx.fillStyle = "#ccc";
        hx.fillRect(i * t + 3, j * t + 3, t - 6, t - 6);
        rx.fillStyle = "#2c2c2c";
        rx.fillRect(i * t + 3, j * t + 3, t - 6, t - 6);
      }
    x.fillStyle = "#9d9a92";
    for (let i = 0; i <= n; i++) {
      x.fillRect(i * t - 2, 0, 4, S);
      x.fillRect(0, i * t - 2, S, 4);
    }
    return pack(c, 1.2, 1.2, hc, 2, rc);
  },

  panel() {
    const S = 512,
      r = rng(141);
    const [c, x] = mk(S, S);
    const [hc, hx] = mk(S, S);
    const [rc, rx] = mk(S, S);
    const g = x.createLinearGradient(0, 0, S, 0);
    g.addColorStop(0, "#8a95a1");
    g.addColorStop(0.5, "#a3adb7");
    g.addColorStop(1, "#8a95a1");
    x.fillStyle = g;
    x.fillRect(0, 0, S, S);
    for (let i = 0; i < 400; i++) {
      x.fillStyle = `rgba(255,255,255,${r() * 0.07})`;
      x.fillRect(0, r() * S, S, 1);
    }
    hx.fillStyle = "#aaa";
    hx.fillRect(0, 0, S, S);
    rx.fillStyle = "#555";
    rx.fillRect(0, 0, S, S);
    for (let i = 0; i < 4; i++) {
      x.fillStyle = "#545c64";
      x.fillRect(i * (S / 4) - 2, 0, 4, S);
      hx.fillStyle = "#000";
      hx.fillRect(i * (S / 4) - 2, 0, 5, S);
    }
    return pack(c, 1.2, 1.2, hc, 2, rc);
  },

  ceilingGrid() {
    const S = 512,
      r = rng(151);
    const [c, x] = mk(S, S);
    const [hc, hx] = mk(S, S);
    x.fillStyle = "#cfcfca";
    x.fillRect(0, 0, S, S);
    hx.fillStyle = "#aaa";
    hx.fillRect(0, 0, S, S);
    const n = 2,
      t = S / n;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        x.fillStyle = "#e9e9e4";
        x.fillRect(i * t + 4, j * t + 4, t - 8, t - 8);
        for (let a = 0; a < 26; a++)
          for (let b = 0; b < 26; b++) {
            if (r() < 0.9) {
              x.fillStyle = "rgba(110,110,105,.45)";
              x.fillRect(i * t + 14 + a * 9.5, j * t + 14 + b * 9.5, 2, 2);
              hx.fillStyle = "#000";
              hx.fillRect(i * t + 14 + a * 9.5, j * t + 14 + b * 9.5, 2, 2);
            }
          }
      }
    x.fillStyle = "#555";
    for (let i = 0; i <= n; i++) {
      x.fillRect(i * t - 3, 0, 6, S);
      x.fillRect(0, i * t - 3, S, 6);
    }
    return pack(c, 1.2, 1.2, hc, 1.5);
  },

  ceilingDark() {
    const S = 512,
      r = rng(161);
    const [c, x] = mk(S, S);
    const [hc, hx] = mk(S, S);
    x.fillStyle = "#26282b";
    x.fillRect(0, 0, S, S);
    hx.fillStyle = "#000";
    hx.fillRect(0, 0, S, S);
    const n = 16;
    for (let i = 0; i < n; i++) {
      const g = x.createLinearGradient(i * (S / n), 0, i * (S / n) + S / n, 0);
      g.addColorStop(0, "#4a4d52");
      g.addColorStop(0.5, "#303236");
      g.addColorStop(1, "#1c1d20");
      x.fillStyle = g;
      x.fillRect(i * (S / n) + 1, 0, S / n - 2, S);
      hx.fillStyle = "#fff";
      hx.fillRect(i * (S / n) + 2, 0, S / n - 4, S);
    }
    speckle(x, S, S, 10, r);
    return pack(c, 1.2, 1.2, hc, 2.5);
  },

  wood() {
    const S = 512,
      r = rng(171);
    const [c, x] = mk(S, S);
    const [hc, hx] = mk(S, S);
    const [rc, rx] = mk(S, S);
    const n = 6,
      t = S / n;
    hx.fillStyle = "#000";
    hx.fillRect(0, 0, S, S);
    rx.fillStyle = "#666";
    rx.fillRect(0, 0, S, S);
    for (let i = 0; i < n; i++) {
      const hue = 28 + r() * 6,
        l = 42 + r() * 12;
      x.fillStyle = `hsl(${hue},45%,${l}%)`;
      x.fillRect(i * t + 1, 0, t - 2, S);
      for (let g = 0; g < 40; g++) {
        x.strokeStyle = `rgba(60,30,10,${0.05 + r() * 0.12})`;
        x.lineWidth = 1;
        x.beginPath();
        const gx = i * t + r() * t;
        x.moveTo(gx, 0);
        x.bezierCurveTo(gx + r() * 6 - 3, S * 0.3, gx + r() * 6 - 3, S * 0.6, gx, S);
        x.stroke();
      }
      const cut = r() * S;
      x.fillStyle = "rgba(30,15,5,.5)";
      x.fillRect(i * t, cut, t, 1.5);
      hx.fillStyle = "#bbb";
      hx.fillRect(i * t + 2, 0, t - 4, S);
    }
    return pack(c, 1.5, 1.5, hc, 1.5, rc);
  },

  darkWood() {
    const S = 256,
      r = rng(181);
    const [c, x] = mk(S, S);
    x.fillStyle = "#3a2417";
    x.fillRect(0, 0, S, S);
    for (let g = 0; g < 120; g++) {
      x.strokeStyle = `rgba(${r() < 0.5 ? "10,5,0" : "120,70,40"},${0.05 + r() * 0.12})`;
      x.beginPath();
      const gx = r() * S;
      x.moveTo(gx, 0);
      x.bezierCurveTo(gx + r() * 8 - 4, S * 0.3, gx + r() * 8 - 4, S * 0.6, gx, S);
      x.stroke();
    }
    return pack(c, 1, 1);
  },

  carpet() {
    const S = 512,
      r = rng(191);
    const [c, x] = mk(S, S);
    const [hc, hx] = mk(S, S);
    x.fillStyle = "#5b1f2b";
    x.fillRect(0, 0, S, S);
    hx.fillStyle = "#666";
    hx.fillRect(0, 0, S, S);
    x.strokeStyle = "#b8935a";
    x.lineWidth = 3;
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        const cx = i * 128 + 64,
          cy = j * 128 + 64;
        x.beginPath();
        x.moveTo(cx, cy - 40);
        x.quadraticCurveTo(cx + 40, cy, cx, cy + 40);
        x.quadraticCurveTo(cx - 40, cy, cx, cy - 40);
        x.stroke();
        x.fillStyle = "#7d2b3b";
        x.beginPath();
        x.arc(cx, cy, 10, 0, 7);
        x.fill();
        x.beginPath();
        x.arc(cx + 64, cy + 64, 5, 0, 7);
        x.fillStyle = "#b8935a";
        x.fill();
      }
    speckle(x, S, S, 36, r);
    speckle(hx, S, S, 90, r);
    return pack(c, 2, 2, hc, 1.2);
  },

  /* ---------- Track bed : ballast + concrete sleepers ---------- */
  trackbed() {
    const W = 512,
      H = 192,
      r = rng(201);
    const [c, x] = mk(W, H);
    const [hc, hx] = mk(W, H);
    x.fillStyle = "#6c6a66";
    x.fillRect(0, 0, W, H);
    hx.fillStyle = "#888";
    hx.fillRect(0, 0, W, H);
    for (let i = 0; i < 9000; i++) {
      const l = 60 + r() * 90;
      x.fillStyle = `rgb(${l},${l - 2},${l - 6})`;
      const px = r() * W,
        py = r() * H,
        s = 2 + r() * 4;
      x.fillRect(px, py, s, s * 0.8);
      const g = 80 + r() * 175;
      hx.fillStyle = `rgb(${g},${g},${g})`;
      hx.fillRect(px, py, s, s * 0.8);
    }
    // sleeper across (perpendicular to rails) – tile = 4.0m x 1.2m  (rails run along V)
    const sw = (2.6 / 4.0) * W;
    const sx = (W - sw) / 2;
    const sy = (0.3 / 1.2) * H,
      sh = (0.26 / 1.2) * H;
    x.fillStyle = "#8d8c87";
    x.fillRect(sx, sy, sw, sh);
    x.fillStyle = "rgba(0,0,0,.25)";
    x.fillRect(sx, sy + sh - 3, sw, 3);
    hx.fillStyle = "#e0e0e0";
    hx.fillRect(sx, sy, sw, sh);
    speckle(x, W, H, 30, r);
    return pack(c, 4, 1.2, hc, 3);
  },

  asphalt() {
    const S = 512,
      r = rng(211);
    const [c, x] = mk(S, S);
    const [hc, hx] = mk(S, S);
    x.fillStyle = "#3a3b3e";
    x.fillRect(0, 0, S, S);
    hx.fillStyle = "#888";
    hx.fillRect(0, 0, S, S);
    for (let i = 0; i < 14000; i++) {
      const l = 40 + r() * 70;
      x.fillStyle = `rgb(${l},${l},${l + 3})`;
      x.fillRect(r() * S, r() * S, 1 + r() * 2, 1 + r() * 2);
    }
    speckle(hx, S, S, 100, r);
    return pack(c, 4, 4, hc, 1.2);
  },

  zebra() {
    const S = 512,
      r = rng(221);
    const [c, x] = mk(S, S);
    x.fillStyle = "#3a3b3e";
    x.fillRect(0, 0, S, S);
    for (let i = 0; i < 4; i++) {
      x.fillStyle = "#e9e9e4";
      x.fillRect(i * 128 + 10, 0, 70, S);
    }
    speckle(x, S, S, 28, r);
    return pack(c, 4, 4);
  },

  pavers() {
    const S = 512,
      r = rng(231);
    const [c, x] = mk(S, S);
    const [hc, hx] = mk(S, S);
    x.fillStyle = "#77736d";
    x.fillRect(0, 0, S, S);
    hx.fillStyle = "#000";
    hx.fillRect(0, 0, S, S);
    const n = 10,
      t = S / n;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const l = 62 + r() * 14;
        x.fillStyle = `hsl(${20 + r() * 10},${6 + r() * 5}%,${l}%)`;
        x.fillRect(i * t + 1.5, j * t + 1.5, t - 3, t - 3);
        hx.fillStyle = "#ccc";
        hx.fillRect(i * t + 2, j * t + 2, t - 4, t - 4);
      }
    speckle(x, S, S, 20, r);
    return pack(c, 4, 4, hc, 2.2);
  },

  grass() {
    const S = 256,
      r = rng(241);
    const [c, x] = mk(S, S);
    x.fillStyle = "#4f7f3a";
    x.fillRect(0, 0, S, S);
    for (let i = 0; i < 5000; i++) {
      x.fillStyle = `hsl(${85 + r() * 30},${40 + r() * 20}%,${22 + r() * 22}%)`;
      x.fillRect(r() * S, r() * S, 1, 2 + r() * 4);
    }
    return pack(c, 3, 3);
  },

  foliage() {
    const S = 256,
      r = rng(251);
    const [c, x] = mk(S, S);
    const [hc, hx] = mk(S, S);
    x.fillStyle = "#c9a82b";
    x.fillRect(0, 0, S, S);
    hx.fillStyle = "#555";
    hx.fillRect(0, 0, S, S);
    for (let i = 0; i < 700; i++) {
      x.fillStyle = `hsl(${42 + r() * 18},${70 + r() * 25}%,${38 + r() * 22}%)`;
      const px = r() * S,
        py = r() * S;
      x.beginPath();
      x.moveTo(px, py);
      x.lineTo(px + 8 + r() * 6, py - 3);
      x.lineTo(px + 8 + r() * 6, py + 6);
      x.closePath();
      x.fill();
      hx.fillStyle = `rgb(${r() * 255},${r() * 255},${r() * 255})`;
      hx.fillRect(px, py, 6, 6);
    }
    return pack(c, 1.5, 1.5, hc, 2);
  },

  /* ---------- Curtain-wall facades (day colour + night emissive) ---------- */
  towerA: () => facade(301, "#35506b", "#9ec4e6", 0.9),
  towerB: () => facade(302, "#4b5a5f", "#cfe0e0", 1.0),
  towerC: () => facade(303, "#6d6a64", "#ffe7b0", 0.85),
  towerD: () => facade(304, "#2d3b4d", "#bde0ff", 1.1),
};

function facade(seed: number, base: string, lit: string, density: number): TexSet {
  const S = 512,
    r = rng(seed);
  const [c, x] = mk(S, S);
  const [e, ex] = mk(S, S);
  const [rc, rx] = mk(S, S);
  x.fillStyle = base;
  x.fillRect(0, 0, S, S);
  ex.fillStyle = "#000";
  ex.fillRect(0, 0, S, S);
  rx.fillStyle = "#777";
  rx.fillRect(0, 0, S, S);
  const cols = 8,
    rows = 12,
    cw = S / cols,
    rh = S / rows;
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++) {
      const g = x.createLinearGradient(i * cw, j * rh, i * cw + cw, j * rh + rh);
      g.addColorStop(0, "#8fb4d6");
      g.addColorStop(0.5, "#4d6f93");
      g.addColorStop(1, "#243a52");
      x.fillStyle = g;
      x.fillRect(i * cw + 3, j * rh + 4, cw - 6, rh - 8);
      rx.fillStyle = "#1c1c1c";
      rx.fillRect(i * cw + 3, j * rh + 4, cw - 6, rh - 8);
      if (r() < 0.38 * density) {
        ex.fillStyle = lit;
        ex.globalAlpha = 0.45 + r() * 0.5;
        ex.fillRect(i * cw + 4, j * rh + 5, cw - 8, rh - 10);
        ex.globalAlpha = 1;
      }
    }
  x.fillStyle = "rgba(255,255,255,.15)";
  for (let j = 0; j <= rows; j++) x.fillRect(0, j * rh - 1, S, 2);
  return { map: tex(c, 8, 8), rough: tex(rc, 8, 8, false), emissive: tex(e, 8, 8), tw: 8, th: 8 };
}

const cache = new Map<string, TexSet>();
export function getTex(name: string): TexSet | undefined {
  if (cache.has(name)) return cache.get(name);
  const g = gens[name];
  if (!g) return undefined;
  const t = g();
  cache.set(name, t);
  return t;
}

/* ------------------------------------------------------------------ */
/*  Atlas – signs, posters, packaging all packed into shared pages so  */
/*  thousands of unique labels cost only a handful of draw calls.      */
/* ------------------------------------------------------------------ */
export interface AtlasCell {
  page: string; // material key
  uv: [number, number, number, number]; // u0,v0,u1,v1
}

export class Atlas {
  pages: { key: string; canvas: HTMLCanvasElement; ctx: Ctx; used: number; tex?: THREE.CanvasTexture }[] = [];
  cols: number;
  rows: number;
  constructor(public prefix: string, public cw: number, public ch: number, public size = 2048, public emissive = false) {
    this.cols = Math.floor(size / cw);
    this.rows = Math.floor(size / ch);
  }
  alloc(draw: (ctx: Ctx, w: number, h: number) => void): AtlasCell {
    let p = this.pages[this.pages.length - 1];
    if (!p || p.used >= this.cols * this.rows) {
      const [canvas, ctx] = mk(this.size, this.size);
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, this.size, this.size);
      p = { key: `${this.prefix}${this.pages.length}`, canvas, ctx, used: 0 };
      this.pages.push(p);
    }
    const i = p.used++;
    const cx = (i % this.cols) * this.cw,
      cy = Math.floor(i / this.cols) * this.ch;
    p.ctx.save();
    p.ctx.translate(cx, cy);
    p.ctx.beginPath();
    p.ctx.rect(0, 0, this.cw, this.ch);
    p.ctx.clip();
    draw(p.ctx, this.cw, this.ch);
    p.ctx.restore();
    const e = 0.5 / this.size;
    return {
      page: p.key,
      uv: [(cx + 1) / this.size + e, 1 - (cy + this.ch - 1) / this.size + e, (cx + this.cw - 1) / this.size - e, 1 - (cy + 1) / this.size - e],
    };
  }
  textures(): Map<string, THREE.CanvasTexture> {
    const m = new Map<string, THREE.CanvasTexture>();
    for (const p of this.pages) {
      if (!p.tex) {
        const t = new THREE.CanvasTexture(p.canvas);
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 8;
        t.needsUpdate = true;
        p.tex = t;
      }
      m.set(p.key, p.tex);
    }
    return m;
  }
}

export const FONT_JP = `"Hiragino Sans","Hiragino Kaku Gothic ProN","Noto Sans JP","Yu Gothic","Meiryo","Segoe UI",system-ui,sans-serif`;

export function fitText(ctx: Ctx, text: string, maxW: number, size: number, weight = "700") {
  let s = size;
  ctx.font = `${weight} ${s}px ${FONT_JP}`;
  while (ctx.measureText(text).width > maxW && s > 8) {
    s -= 2;
    ctx.font = `${weight} ${s}px ${FONT_JP}`;
  }
  return s;
}

export const signAtlas = new Atlas("sign", 512, 128, 2048, true);
export const posterAtlas = new Atlas("poster", 256, 256, 2048, false);
export const bigAtlas = new Atlas("big", 1024, 512, 2048, true);
