'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { countBlocks, type Axis, type Build, type Count } from '@/lib/build';
import { codeFor, drawGrid } from '@/lib/draw';
import { fromNames, gridSize, labels, layerCells, layerCoord, layerCount, orderText, rowSteps, sideNames, viewText, type View } from '@/lib/layers';
import { Camera3D } from '@/lib/scene';
import { PROJECT } from '@/lib/projects';
import GuideText from './GuideText';
import Materials from './Materials';

interface Part { title: string; img: string; w: number; h: number }
interface Piece { layer: number; name: string; parts: Part[]; counts: Count[]; steps: { row: string; text: string }[]; shot: string | null }
const turnOf: Record<Axis, string> = { y: 'Floor by floor', x: 'Slices, west and east', z: 'Slices, north and south' };
const tick = () => new Promise((r) => setTimeout(r));

export default function PrintDialog({ build, start, onClose }: { build: Build; start: View; onClose: () => void }) {
  const [view, setView] = useState<View>(start), [mode, setMode] = useState<'color' | 'mono'>('color'), [paper, setPaper] = useState<'A4' | 'letter'>('A4');
  const [codesOn, setCodesOn] = useState(false), [ghost, setGhost] = useState(false), [steps, setSteps] = useState(true), [shots, setShots] = useState(true), [cover, setCover] = useState(true), [per, setPer] = useState<1 | 2>(1);
  const n = layerCount(build.size, view), full = useMemo(() => layersUsed(build, view), [build, view]);
  const [range, setRange] = useState<[number, number]>([1, n]);
  const [pieces, setPieces] = useState<Piece[]>([]), [hero, setHero] = useState<string | null>(null), [done, setDone] = useState(0), [ready, setReady] = useState(false), [no3d, setNo3d] = useState(false);
  const all = useMemo(() => countBlocks(build.cells.values()), [build]);
  const codes = useMemo(() => new Map(all.map((c, i) => [c.id, codeFor(i)])), [all]);
  const guide = PROJECT.get(build.guide)?.guide;
  const withCodes = mode === 'mono' || codesOn;
  const dlg = useRef<HTMLDivElement>(null);
  const picked = full.filter((l) => l + 1 >= range[0] && l + 1 <= range[1]);
  const pickedKey = picked.join();

  useEffect(() => { dlg.current?.focus(); const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [onClose]);
  useEffect(() => {
    let stop = false, cam: Camera3D | null = null; setReady(false); setDone(0);
    (async () => {
      await tick(); if (stop) return;
      await document.fonts.load('600 20px "Rubik Variable"').catch(() => {});
      try { cam = new Camera3D(900, 640); setHero(cam.shot(build, null, view, mode === 'mono')); } catch { setNo3d(true); }
      const [w, h] = gridSize(build.size, view), lab = labels(build.size, view), out: Piece[] = [], MAXC = 32;
      for (const i of picked) {
        if (stop) break;
        const cells = layerCells(build, view, i), parts: Part[] = [];
        for (let r = 0; r < h; r += MAXC) for (let c = 0; c < w; c += MAXC) {
          const cols = Math.min(MAXC, w - c), rows = Math.min(MAXC, h - r);
          if ((w > MAXC || h > MAXC) && !cells.some(({ pos }) => pos.col >= c && pos.col < c + cols && pos.row >= r && pos.row < r + rows)) continue;
          const s = Math.max(cols, rows) > 20 ? 48 : 64, m = Math.round(s * 0.9), cv = document.createElement('canvas');
          cv.width = cols * s + m * 2; cv.height = rows * s + m * 2;
          drawGrid(cv.getContext('2d')!, build, { view, layer: i, cell: s, col0: c, row0: r, cols, rows, mode, codes, showCodes: codesOn, ghost, margin: m });
          parts.push({ title: w > MAXC || h > MAXC ? `${lab.colAxis}${lab.cols[c]}–${lab.cols[c + cols - 1]}, ${lab.rowAxis}${lab.rows[r]}–${lab.rows[r + rows - 1]}` : '', img: cv.toDataURL('image/png'), w: cv.width, h: cv.height });
        }
        out.push({ layer: i, name: `${view.axis.toUpperCase()}${layerCoord(build.size, view, i) + 1}`, parts, counts: countBlocks(cells.map((q) => q.c)), steps: steps ? rowSteps(build, view, i) : [], shot: shots && cam ? cam.shot(build, { view, layer: i }, view, mode === 'mono') : null });
        setDone(out.length); await tick();
      }
      cam?.destroy(); cam = null;
      if (!stop) { setPieces(out); setReady(true); }
    })();
    return () => { stop = true; };
  }, [build, view, mode, codesOn, ghost, steps, shots, pickedKey]);

  const pick = (v: View) => { setView(v); setRange([1, layerCount(build.size, v)]); };
  const lab = labels(build.size, view), names = sideNames(view), sizeText = `${build.size[0]} wide × ${build.size[1]} tall × ${build.size[2]} deep`;
  const num = (v: string, a: number, b: number) => Math.max(a, Math.min(b, Math.round(Number(v)) || a));
  const check = (label: string, on: boolean, set: (b: boolean) => void, off = false) => <label className="check"><input type="checkbox" checked={on} disabled={off} onChange={(e) => set(e.target.checked)} />{label}</label>;
  const sheets: Piece[][] = []; for (let i = 0; i < pieces.length; i += per) sheets.push(pieces.slice(i, i + per));

  return createPortal(
    <div className="print" role="dialog" aria-modal="true" aria-label="Print layers" tabIndex={-1} ref={dlg}>
      <style>{`@page{size:${paper} portrait;margin:10mm}`}</style>
      <aside className="print-ui">
        <div className="print-head"><h2>Print layers</h2><button className="btn" onClick={onClose}>Close</button></div>
        <fieldset><legend>Slice along</legend>
          <div className="seg">{(['y', 'x', 'z'] as Axis[]).map((a) => <button key={a} aria-pressed={view.axis === a} onClick={() => pick({ axis: a, from: 0 })}>{a.toUpperCase()}</button>)}</div>
          <p className="note">{turnOf[view.axis]}. {viewText(view)}</p>
          <label className="row">Start from<select className="field" value={view.from} onChange={(e) => pick({ axis: view.axis, from: Number(e.target.value) as 0 | 1 })}>{fromNames(view.axis).map((x, i) => <option key={x} value={i}>{x}</option>)}</select></label>
        </fieldset>
        <fieldset><legend>Colour</legend>
          <div className="seg"><button aria-pressed={mode === 'color'} onClick={() => setMode('color')}>Block pictures</button><button aria-pressed={mode === 'mono'} onClick={() => setMode('mono')}>Black & white</button></div>
          {mode === 'color' ? check('Add a letter on each block', codesOn, setCodesOn) : <p className="note">Each block gets a letter, so it stays clear without colour.</p>}
        </fieldset>
        <fieldset><legend>Layers</legend>
          <div className="row">From<input className="field num" type="number" min={1} max={range[1]} value={range[0]} aria-label="First layer" onChange={(e) => setRange([num(e.target.value, 1, range[1]), range[1]])} />to<input className="field num" type="number" min={range[0]} max={n} value={range[1]} aria-label="Last layer" onChange={(e) => setRange([range[0], num(e.target.value, range[0], n)])} /></div>
          <p className="note">{picked.length} {picked.length === 1 ? 'layer' : 'layers'} with blocks. Empty layers are skipped.</p>
        </fieldset>
        <fieldset><legend>On the page</legend>
          {check(guide ? 'Cover, materials and guide' : 'Cover with materials list', cover, setCover)}{check('Written steps, row by row', steps, setSteps)}{check('3D picture of the build so far', shots, setShots, no3d)}{check('Faint previous layer', ghost, setGhost)}
          <label className="row">Layers per page<select className="field" value={per} onChange={(e) => setPer(Number(e.target.value) as 1 | 2)}><option value={1}>1</option><option value={2}>2</option></select></label>
          <label className="row">Paper<select className="field" value={paper} onChange={(e) => setPaper(e.target.value as 'A4')}><option value="A4">A4</option><option value="letter">US Letter</option></select></label>
        </fieldset>
        <button className="btn go" disabled={!ready || !picked.length} onClick={() => window.print()}>{ready ? 'Print or save as PDF' : `Drawing layer ${Math.min(done + 1, picked.length)} of ${picked.length}…`}</button>
      </aside>
      <div className={'sheets ' + (mode === 'mono' ? 'mono' : '')}>
        {cover && <section className="sheet cover">
          <h1>{build.name}</h1><p className="sub">{sizeText} · {all.reduce((a, c) => a + c.n, 0)} blocks</p>
          {hero && <img className="hero" src={hero} alt="The finished build" />}
          <h2>How to read the layers</h2>
          <p>Build along {view.axis.toUpperCase()}, {orderText(view).toLowerCase()}. {viewText(view)} The numbers across are {lab.colAxis} and the numbers down are {lab.rowAxis}. Left is {names[0].toLowerCase()} and right is {names[1].toLowerCase()}. A heavy line marks every 5 blocks.</p>
          <h2>Materials</h2><Materials list={all} codes={withCodes ? codes : undefined} />
        </section>}
        {cover && guide && <section className="sheet"><h2>{build.name}: build guide</h2><GuideText guide={guide} /></section>}
        {sheets.map((s) => <section className={'sheet per' + per} key={s[0].layer}>{s.map((q) => (
          <article className="piece" key={q.layer}>
            <header><h2>Layer {q.layer + 1} <span>of {n}</span></h2><p>{q.name} · {viewText(view)}</p></header>
            <div className="body">
              <div className="grids">{q.parts.map((g) => <figure key={g.title}>{g.title && <figcaption>{g.title}</figcaption>}<img src={g.img} alt={`Plan of layer ${q.layer + 1} ${g.title}`} style={{ aspectRatio: `${g.w}/${g.h}` }} /></figure>)}</div>
              <div className="side"><div><h3>Blocks for this layer</h3><Materials list={q.counts} codes={withCodes ? codes : undefined} /></div>{q.shot && <img className="shot" src={q.shot} alt={`The build after layer ${q.layer + 1}`} />}</div>
            </div>
            {q.steps.length > 0 && <div className="steps"><h3>Steps</h3><ol>{q.steps.map((t) => <li key={t.row}><b>{t.row}</b> {t.text}</li>)}</ol></div>}
          </article>))}</section>)}
        {!picked.length && <p className="sheet">There are no blocks in these layers yet. Add some blocks, or choose other layers.</p>}
      </div>
    </div>, document.body);
}
function layersUsed(b: Build, v: View) { const o: number[] = []; for (let i = 0; i < layerCount(b.size, v); i++) if (layerCells(b, v, i).length) o.push(i); return o; }
