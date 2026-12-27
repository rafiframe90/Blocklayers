'use client';
import { useEffect, useRef, useState } from 'react';
import type { Build, Vec } from '@/lib/build';
import { drawGrid } from '@/lib/draw';
import { cellName, gridSize, sideNames, toGrid, toWorld, type View, axisIndex, layerCoord } from '@/lib/layers';
import type { Tool } from './actions';

interface Props {
  placeAt: Map<string, string> | null;
  build: Build; version: number; view: View; layer: number; ghost: boolean; tool: Tool; selection: [Vec, Vec] | null; pasteSize: Vec | null;
  onPoint: (p: Vec, erase: boolean) => void; onRect: (a: Vec, b: Vec) => void;
}
export default function LayerView(p: Props) {
  const wrap = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 }), [zoom, setZoom] = useState(1), [hover, setHover] = useState<{ col: number; row: number } | null>(null);
  const drag = useRef<{ a: { col: number; row: number }; last: string; erase: boolean } | null>(null), [rect, setRect] = useState<{ col: number; row: number } | null>(null);
  const [w, h] = gridSize(p.build.size, p.view), M = 22;
  const fit = Math.max(6, Math.min((box.w - M * 2 - 4) / w, (box.h - M * 2 - 4) / h)), cell = Math.floor(fit * zoom);

  useEffect(() => { const o = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height })); o.observe(wrap.current!); return () => o.disconnect(); }, []);
  useEffect(() => {
    const c = cv.current!; if (!box.w || cell < 1) return;
    const d = Math.min(2, window.devicePixelRatio || 1), cs = Math.round(cell * d), m = Math.round(M * d), k = cs / cell;
    c.width = w * cs + m * 2; c.height = h * cs + m * 2; c.style.width = c.width / k + 'px'; c.style.height = c.height / k + 'px';
    const x = c.getContext('2d')!;
    drawGrid(x, p.build, { view: p.view, layer: p.layer, cell: cs, cols: w, rows: h, mode: 'color', ghost: p.ghost, margin: m, paper: '#fbfcf8' });
    const frame = (a: { col: number; row: number }, b: { col: number; row: number }, color: string) => {
      const x0 = Math.min(a.col, b.col), y0 = Math.min(a.row, b.row);
      x.strokeStyle = color; x.lineWidth = Math.max(2, 2.5 * d); x.strokeRect(m + x0 * cs, m + y0 * cs, (Math.abs(a.col - b.col) + 1) * cs, (Math.abs(a.row - b.row) + 1) * cs);
    };
    if (p.selection) { const i = axisIndex(p.view.axis), q = layerCoord(p.build.size, p.view, p.layer); if (p.selection[0][i] <= q && p.selection[1][i] >= q) frame(toGrid(p.build.size, p.view, p.selection[0]), toGrid(p.build.size, p.view, p.selection[1]), '#d2301f'); }
    if (drag.current && rect) frame(drag.current.a, rect, '#10180e');
    else if (hover) {
      if (p.tool === 'paste' && p.pasteSize) { const a = toWorld(p.build.size, p.view, p.layer, hover.col, hover.row); frame(hover, toGrid(p.build.size, p.view, a.map((v, i) => v + p.pasteSize![i] - 1) as Vec), '#10180e'); }
      else frame(hover, hover, p.tool === 'erase' ? '#d2301f' : '#10180e');
    }
  }, [box, cell, w, h, p.version, p.view, p.layer, p.ghost, p.selection, p.tool, p.pasteSize, hover, rect, p.build]);

  const at = (e: React.PointerEvent) => {
    const r = cv.current!.getBoundingClientRect(), col = Math.floor((e.clientX - r.left - M) / cell), row = Math.floor((e.clientY - r.top - M) / cell);
    return col >= 0 && row >= 0 && col < w && row < h ? { col, row } : null;
  };
  const world = (g: { col: number; row: number }) => toWorld(p.build.size, p.view, p.layer, g.col, g.row);
  const isRect = p.tool === 'box' || p.tool === 'select', paints = p.tool === 'place' || p.tool === 'erase' || p.tool === 'paint';
  const finish = () => {
    if (drag.current) { if (rect && !drag.current.erase) p.onRect(world(drag.current.a), world(rect)); else p.build.end(); }
    drag.current = null; setRect(null);
  };
  const names = sideNames(p.view), over = hover && p.build.get(...world(hover)), pos = hover && world(hover);
  return (
    <div className="layer">
      <div className="layer-scroll" ref={wrap}>
        <canvas ref={cv} role="img" aria-label="The layer you are editing" style={{ touchAction: zoom > 1 && !paints && !isRect ? 'auto' : 'none' }}
          onContextMenu={(e) => e.preventDefault()}
          onPointerDown={(e) => {
            const g = at(e); if (!g || e.button === 1) return; e.currentTarget.setPointerCapture(e.pointerId);
            const erase = e.button === 2; drag.current = { a: g, last: g.col + ',' + g.row, erase };
            if (isRect && !erase) setRect(g); else { p.build.begin(); p.onPoint(world(g), erase); }
          }}
          onPointerMove={(e) => {
            const g = at(e); setHover((o) => (o?.col === g?.col && o?.row === g?.row ? o : g)); const d = drag.current; if (!g || !d) return;
            if (isRect && !d.erase) { setRect((o) => (o?.col === g.col && o.row === g.row ? o : g)); return; }
            if (d.last === g.col + ',' + g.row || !(paints || d.erase)) return;
            // Fill in any squares skipped by a fast drag.
            const [lc, lr] = d.last.split(',').map(Number), n = Math.max(Math.abs(g.col - lc), Math.abs(g.row - lr));
            for (let i = 1; i <= n; i++) p.onPoint(world({ col: Math.round(lc + ((g.col - lc) * i) / n), row: Math.round(lr + ((g.row - lr) * i) / n) }), d.erase);
            d.last = g.col + ',' + g.row;
          }}
          onPointerUp={finish} onPointerCancel={finish} onPointerLeave={() => setHover(null)} />
      </div>
      <div className="layer-foot">
        <span className="where">{pos ? <>X{pos[0] + 1} Y{pos[1] + 1} Z{pos[2] + 1}{over ? ` · ${p.placeAt?.get(pos.join()) || cellName(over)}` : ' · empty'}</> : <>Left is {names[0].toLowerCase()}, right is {names[1].toLowerCase()}</>}</span>
        <span className="zoom"><button className="btn sq" aria-label="Zoom out" disabled={zoom <= 1} onClick={() => setZoom(Math.max(1, zoom / 1.5))}>−</button><button className="btn sq" aria-label="Zoom in" disabled={zoom > 5} onClick={() => setZoom(zoom * 1.5)}>+</button></span>
      </div>
    </div>
  );
}
