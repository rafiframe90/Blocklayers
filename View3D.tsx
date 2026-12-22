'use client';
import { useEffect, useRef, useState } from 'react';
import type { Build, Vec } from '@/lib/build';
import type { View } from '@/lib/layers';
import { Stage, type Hit } from '@/lib/scene';
import type { Tool } from './actions';

interface Props {
  build: Build; version: number; view: View; layer: number; clip: boolean; tool: Tool; corner: Vec | null; depth: number; pasteSize: Vec | null;
  selection: [Vec, Vec] | null; onAct: (hit: Hit, erase: boolean) => void; onPick: (hit: Hit) => void;
}
const usesBlock: Tool[] = ['erase', 'paint', 'fill', 'pick'];

export default function View3D(p: Props) {
  const host = useRef<HTMLDivElement>(null), stage = useRef<Stage | null>(null), live = useRef(p); live.current = p;
  const [bad, setBad] = useState(false);

  useEffect(() => {
    let s: Stage;
    try { s = new Stage(host.current!, p.build); } catch { setBad(true); return; }
    stage.current = s; if (process.env.NODE_ENV !== 'production') (window as any).__stage = s;
    const el = s.renderer.domElement; let down: { x: number; y: number; b: number; id: number } | null = null, fingers = 0;
    const show = (x: number, y: number) => {
      const q = live.current, h = s.pick(x, y); if (!h) return s.cursor(null);
      const target = usesBlock.includes(q.tool) ? (h.block ? h.cell : null) : h.next;
      if (!target) return s.cursor(null);
      if (q.tool === 'paste' && q.pasteSize) return s.cursor(target, target.map((v, i) => v + q.pasteSize![i] - 1) as Vec);
      if ((q.tool === 'box' || q.tool === 'select') && q.corner) {
        const a = q.corner, top = Math.min(q.build.size[1] - 1, Math.max(a[1], target[1]) + q.depth - 1);
        return s.cursor([Math.min(a[0], target[0]), Math.min(a[1], target[1]), Math.min(a[2], target[2])], [Math.max(a[0], target[0]), top, Math.max(a[2], target[2])]);
      }
      s.cursor(target, target, q.tool === 'erase');
    };
    const onDown = (e: PointerEvent) => { fingers++; down = fingers > 1 ? null : { x: e.clientX, y: e.clientY, b: e.button, id: e.pointerId }; };
    const onUp = (e: PointerEvent) => {
      fingers = Math.max(0, fingers - 1);
      const d = down; down = null;
      if (!d || d.id !== e.pointerId || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6) return;
      const h = s.pick(e.clientX, e.clientY); if (!h) return;
      if (d.b === 1) live.current.onPick(h); else live.current.onAct(h, d.b === 2);
      requestAnimationFrame(() => show(e.clientX, e.clientY));
    };
    const onMove = (e: PointerEvent) => { if (e.pointerType === 'mouse' && !e.buttons) show(e.clientX, e.clientY); };
    const cancel = () => { fingers = 0; down = null; }, leave = () => s.cursor(null), menu = (e: Event) => e.preventDefault();
    el.addEventListener('pointerdown', onDown); window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', cancel);
    el.addEventListener('pointermove', onMove); el.addEventListener('pointerleave', leave); el.addEventListener('contextmenu', menu);
    return () => { window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', cancel); s.destroy(); stage.current = null; };
  }, [p.build]);

  useEffect(() => { stage.current?.sync(); }, [p.version]);
  useEffect(() => { stage.current?.setClip(p.clip ? { view: p.view, layer: p.layer } : null); stage.current?.setSlice(p.view, p.layer); }, [p.clip, p.view, p.layer, p.version]);
  useEffect(() => { stage.current?.selection(p.selection?.[0] || null, p.selection?.[1] || null); }, [p.selection]);

  return (
    <div className="stage" ref={host}>
      {bad ? <p className="stage-msg">3D is switched off in this browser. You can still build in the layer view and print.</p>
        : <button className="btn stage-home" onClick={() => stage.current?.home()}>Reset view</button>}
    </div>
  );
}
