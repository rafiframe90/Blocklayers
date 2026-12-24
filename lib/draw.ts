import { BLOCK } from './blocks';
import type { Build, Cell } from './build';
import { labels, toWorld, viewFace, type View } from './layers';
import { DIRS, FACING, faceDepth, facePoint, faceRect, linkMask, partsOf } from './shapes';
import { getAtlas, texPos } from './textures';

/** Draws the real look of a block from one side. */
export function drawBlock(ctx: CanvasRenderingContext2D, c: Cell, mask: number, face: number, x: number, y: number, s: number) {
  const atlas = getAtlas();
  ctx.imageSmoothingEnabled = false;
  if (BLOCK.get(c.id)!.shape === 'crop') {
    const [tx, ty] = texPos(face === 2 || face === 3 ? BLOCK.get(c.id)!.top : BLOCK.get(c.id)!.side);
    ctx.drawImage(atlas, tx, ty, 16, 16, Math.round(x), Math.round(y), Math.round(x + s) - Math.round(x), Math.round(y + s) - Math.round(y)); return;
  }
  const parts = [...partsOf(c, mask)].sort((a, b) => faceDepth(b.box, face) - faceDepth(a.box, face));
  for (const p of parts) {
    const [u0, v0, u1, v1] = faceRect(p.box, face), [tx, ty] = texPos(p.tex[face]);
    const X = Math.round(x + u0 * s), Y = Math.round(y + (1 - v1) * s), X1 = Math.round(x + u1 * s), Y1 = Math.round(y + (1 - v0) * s);
    if (X1 <= X || Y1 <= Y) continue;
    ctx.drawImage(atlas, tx + u0 * 16, ty + (1 - v1) * 16, (u1 - u0) * 16, (v1 - v0) * 16, X, Y, X1 - X, Y1 - Y);
    const d = faceDepth(p.box, face);
    if (d > 0.01) {
      // Lower surfaces are darker with a shadow edge, so slabs and stairs read as slabs and stairs.
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = `rgba(0,0,0,${0.5 * Math.min(d, 0.7)})`;
      if (!BLOCK.get(c.id)!.clear) ctx.fillRect(X, Y, X1 - X, Y1 - Y);
      if (d >= 0.4 && u1 - u0 > 0.9 && !BLOCK.get(c.id)!.clear) { const e = Math.max(1, Math.round(s / 12)); ctx.fillRect(X, Y, X1 - X, e); ctx.fillRect(X, Y + e, e, Y1 - Y - e); }
      ctx.restore();
    } else if (parts.length === 2 && BLOCK.get(c.id)!.shape === 'stairs' && (u1 - u0) * (v1 - v0) < 0.9) {
      // A light edge around the high half shows which way the stairs go, even on dark wood.
      const e = Math.max(1, Math.round(s / 20)); ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = e; ctx.strokeRect(X + e / 2, Y + e / 2, X1 - X - e, Y1 - Y - e);
    }
  }
}

const icons = new Map<string, string>();
/** Small 3D picture of a block, as an image URL. */
export function blockIcon(id: string): string {
  const hit = icons.get(id); if (hit) return hit;
  const P = 96, c = document.createElement('canvas'); c.width = c.height = P;
  const ctx = c.getContext('2d')!; ctx.imageSmoothingEnabled = false;
  const b = BLOCK.get(id)!, atlas = getAtlas();
  const flat = b.shape === 'ladder' || b.shape === 'crop' || b.shape === 'sign' || b.shape === 'button', above = b.shape === 'dust' || b.id === 'rail';
  if (above) drawBlock(ctx, { id, f: 0, h: 0 }, 15, 2, 8, 8, 80);
  else if (flat || b.shape === 'door') {
    if (flat) drawBlock(ctx, { id, f: 0, h: 0 }, 0, 4, 8, 8, 80);
    else { drawBlock(ctx, { id, f: 0, h: 1 }, 0, 4, 26, 2, 46); drawBlock(ctx, { id, f: 0, h: 0 }, 0, 4, 26, 48, 46); }
  } else {
    const k = ['torch', 'lantern', 'lever', 'button'].includes(b.shape) ? 74 : 48;
    const cy = k > 50 ? 66 : P / 2;
    const pt = (p: number[]) => [P / 2 + (p[0] - p[2]) * 0.866 * k, cy + ((p[0] + p[2]) * 0.5 - p[1]) * k];
    for (const part of partsOf({ id, f: b.shape === 'front' || b.shape === 'observer' ? 2 : b.shape === 'bed' ? 0 : 0, h: b.shape === 'piston' || b.shape === 'lever' || b.shape === 'button' ? 1 : 0 }, b.shape === 'fence' ? 10 : b.shape === 'pane' ? 10 : 0)) for (const f of [4, 0, 2]) {
      const [u0, v0, u1, v1] = faceRect(part.box, f), [tx, ty] = texPos(part.tex[f]);
      const o = pt(facePoint(part.box, f, u0, v1)), r = pt(facePoint(part.box, f, u1, v1)), d = pt(facePoint(part.box, f, u0, v0));
      const w = (u1 - u0) * 16, h = (v1 - v0) * 16;
      ctx.setTransform((r[0] - o[0]) / w, (r[1] - o[1]) / w, (d[0] - o[0]) / h, (d[1] - o[1]) / h, o[0], o[1]);
      ctx.drawImage(atlas, tx + u0 * 16, ty + (1 - v1) * 16, w, h, 0, 0, w, h);
      const dark = f === 2 ? 0 : f === 4 ? 0.2 : 0.38;
      if (dark) { ctx.globalCompositeOperation = b.clear ? 'source-atop' : 'source-over'; ctx.fillStyle = `rgba(0,0,0,${dark})`; ctx.fillRect(0, 0, w, h); ctx.globalCompositeOperation = 'source-over'; }
    }
  }
  const url = c.toDataURL(); icons.set(id, url); return url;
}

/** Letter codes for black and white prints: A, B ... Z, AA, AB ... */
export function codeFor(i: number): string { return i < 26 ? String.fromCharCode(65 + i) : codeFor(Math.floor(i / 26) - 1) + String.fromCharCode(65 + (i % 26)); }

export interface GridOpts {
  view: View; layer: number; cell: number;
  /** Part of the layer to draw, in cells. */
  col0?: number; row0?: number; cols: number; rows: number;
  mode: 'color' | 'mono'; codes?: Map<string, string>; showCodes?: boolean; ghost?: boolean;
  margin: number; paper?: string; line?: string;
}
export function drawGrid(ctx: CanvasRenderingContext2D, b: Build, o: GridOpts) {
  const { view, cell: s, cols, rows, margin: m } = o, c0 = o.col0 || 0, r0 = o.row0 || 0, face = viewFace(view);
  const W = cols * s, H = rows * s;
  ctx.fillStyle = o.paper || '#fff'; ctx.fillRect(0, 0, W + m * 2, H + m * 2);
  const maskAt = (p: [number, number, number], c: Cell) => linkMask(c, (dx, dy, dz) => b.get(p[0] + dx, p[1] + dy, p[2] + dz));

  const paint = (layer: number, alpha: number, codes: boolean) => {
    ctx.globalAlpha = alpha;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const p = toWorld(b.size, view, layer, c + c0, r + r0), cell = b.get(...p); if (!cell) continue;
      const x = m + c * s, y = m + r * s;
      if (o.mode === 'color') drawBlock(ctx, cell, maskAt(p, cell), face, x, y, s);
      else {
        const k = BLOCK.get(cell.id)!;
        ctx.fillStyle = codes ? '#e6e6e6' : '#bbb';
        if (codes) ctx.fillRect(x, y, s, s); else { ctx.fillRect(x + s * 0.35, y + s * 0.35, s * 0.3, s * 0.3); continue; }
        if (['stairs', 'door', 'ladder', 'front', 'trapdoor', 'piston', 'observer', 'plate', 'lever', 'button', 'hopper', 'bed', 'sign'].includes(k.shape) && (k.shape !== 'trapdoor' || cell.h) && (k.shape !== 'hopper' || cell.h) && !(['piston', 'observer', 'lever', 'button'].includes(k.shape) && cell.h)) {
          // A thick edge marks the side it points to, when that side is visible in this view.
          const d = DIRS[FACING[cell.f]], t = Math.max(2, s * 0.14), ctr = toWorld(b.size, view, layer, 0, 0);
          const right = toWorld(b.size, view, layer, 1, 0).map((v, i) => v - ctr[i]);
          const down = view.axis === 'y' ? [0, 0, 1] : [0, -1, 0];
          const dr = d[0] * right[0] + d[1] * right[1] + d[2] * right[2], dd = d[0] * down[0] + d[1] * down[1] + d[2] * down[2];
          ctx.fillStyle = '#000';
          if (dr) ctx.fillRect(dr > 0 ? x + s - t : x, y, t, s); else if (dd) ctx.fillRect(x, dd > 0 ? y + s - t : y, s, t);
        }
      }
      if (codes && o.codes) {
        const code = o.codes.get(cell.id) || '?', fs = Math.round(s * (code.length > 1 ? 0.44 : 0.56));
        ctx.font = `600 ${fs}px "Rubik Variable", Arial, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        if (o.mode === 'color') { ctx.lineWidth = Math.max(2, s * 0.12); ctx.strokeStyle = '#fff'; ctx.lineJoin = 'round'; ctx.strokeText(code, x + s / 2, y + s * 0.54); }
        ctx.fillStyle = '#000'; ctx.fillText(code, x + s / 2, y + s * 0.54);
      }
    }
    ctx.globalAlpha = 1;
  };
  if (o.ghost && o.layer > 0) paint(o.layer - 1, 0.24, false);
  paint(o.layer, 1, o.mode === 'mono' || !!o.showCodes);

  const thin = Math.max(1, Math.round(s / 32));
  ctx.fillStyle = o.line || 'rgba(20,30,20,.3)';
  const lab = labels(b.size, view);
  for (let c = 0; c <= cols; c++) line(true, c, false);
  for (let r = 0; r <= rows; r++) line(false, r, false);
  ctx.fillStyle = 'rgba(15,25,15,.8)';
  for (let c = 0; c <= cols; c++) if (c === 0 || c === cols || bold(lab.cols, c + c0)) line(true, c, true);
  for (let r = 0; r <= rows; r++) if (r === 0 || r === rows || bold(lab.rows, r + r0)) line(false, r, true);
  function line(v: boolean, i: number, b2: boolean) { const t = b2 ? thin * 2 : thin, p = Math.round(m + i * s - t / 2); if (v) ctx.fillRect(p, m, t, H); else ctx.fillRect(m, p, W, t); }
  // Heavier line after every 5 blocks, whichever way the numbers run.
  function bold(l: number[], i: number) { return i > 0 && i < l.length && Math.min(l[i - 1], l[i]) % 5 === 0; }

  if (m > 6) {
    const fs = Math.max(8, Math.min(m * 0.52, s * 0.62));
    ctx.font = `500 ${Math.round(fs)}px "Rubik Variable", Arial, sans-serif`; ctx.fillStyle = '#2b332a'; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
    const every = s < 14 ? 5 : 1;
    for (let c = 0; c < cols; c++) { const n = lab.cols[c + c0]; if (n % every && n !== 1) continue; for (const y of [m / 2, m * 1.5 + H]) ctx.fillText(String(n), m + (c + 0.5) * s, y); }
    for (let r = 0; r < rows; r++) { const n = lab.rows[r + r0]; if (n % every && n !== 1) continue; for (const x of [m / 2, m * 1.5 + W]) ctx.fillText(String(n), x, m + (r + 0.5) * s); }
  }
}
