'use client';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Build, countBlocks, parseSaved, type Axis, type Vec } from '@/lib/build';
import { BLOCK, isPair, settings } from '@/lib/blocks';
import { fromNames, layerCells, layerCoord, layerCount, layerOf, orderText, viewText, type View } from '@/lib/layers';
import { PROJECT } from '@/lib/projects';
import type { Hit } from '@/lib/scene';
import { download, lastId, loadLocal, newId, saveLocal } from '@/lib/storage';
import { brushCell, clear, copy, fillBox, flood, paste, put, span, turnClip, type Brush, type Clipboard, type Tool } from './actions';
import { PLACES } from '@/lib/places';
import GuideText from './GuideText';
import BuildsDialog from './BuildsDialog';
import LayerView from './LayerView';
import Materials from './Materials';
import Palette from './Palette';
import PrintDialog from './PrintDialog';
import View3D from './View3D';

const TOOLS: [Tool, string, string, string][] = [
  ['place', 'Place', 'B', 'Click to place a block. Right-click removes one.'], ['erase', 'Erase', 'E', 'Click a block to remove it.'],
  ['paint', 'Swap', 'P', 'Click a block to change it to the chosen one.'], ['fill', 'Fill', 'G', 'Changes all touching blocks of the same kind. On a layer it also fills empty space.'],
  ['box', 'Box', 'U', 'Two corners make a box, wall or floor.'], ['select', 'Select', 'S', 'Two corners select an area to copy, move or delete.'], ['pick', 'Pick', 'I', 'Click a block to use that block.'],
];
type Tab = '3d' | 'layer' | 'blocks' | 'list' | 'guide';

/** Opens what the address asks for: a project, a saved build, a new one, or the last one used. */
function firstBuild(): [Build, string] {
  const b = new Build(), q = new URLSearchParams(location.search), p = PROJECT.get(q.get('project') || '');
  if (p) { b.replace(p.name, [...p.size] as Vec, p.cells(), p.id); return [b, newId()]; }
  const id = q.has('new') ? null : q.get('id') || lastId(), s = id ? loadLocal(id) : null;
  if (s && id) { b.replace(s.name, s.size, s.cells, s.guide); return [b, id]; }
  b.replace('My build', [16, 16, 16], new Map()); return [b, newId()];
}

export default function Editor() {
  const [[build, firstId]] = useState(firstBuild);
  const version = useSyncExternalStore(build.subscribe, build.getVersion);
  const [id, setId] = useState(firstId), [tool, setToolRaw] = useState<Tool>('place');
  const [brush, setBrushRaw] = useState<Brush>({ id: 'oak_planks', f: 0, h: 0, mirrorX: false, mirrorZ: false, depth: 1, hollow: false });
  const [recent, setRecent] = useState<string[]>(['oak_planks']);
  const [view, setViewRaw] = useState<View>({ axis: 'y', from: 0 }), [layerRaw, setLayer] = useState(0), [clip, setClip] = useState(false), [ghost, setGhost] = useState(true);
  const [corner, setCorner] = useState<Vec | null>(null), [sel, setSel] = useState<[Vec, Vec] | null>(null), [clipb, setClipb] = useState<Clipboard | null>(null);
  const [tab, setTab] = useState<Tab>('3d'), [side, setSide] = useState<'layer' | 'list' | 'guide'>(build.guide ? 'guide' : 'layer');
  const [dialog, setDialog] = useState<'builds' | 'size' | 'print' | null>(null), [msg, setMsg] = useState('');
  const file = useRef<HTMLInputElement>(null);
  const n = layerCount(build.size, view), layer = Math.min(layerRaw, n - 1);

  // Refreshing the page then opens this build again, not a second copy.
  useEffect(() => { history.replaceState(null, '', '/build?id=' + firstId); }, [firstId]);
  const setBrush = useCallback((p: Partial<Brush>) => {
    setBrushRaw((b) => ({ ...b, ...p }));
    if (p.id) { const i = p.id; setRecent((r) => (r.includes(i) ? r : [i, ...r].slice(0, 12))); setToolRaw((t) => (t === 'erase' || t === 'pick' || t === 'select' || t === 'paste' ? 'place' : t)); }
  }, []);
  const setTool = useCallback((t: Tool) => { setToolRaw(t); setCorner(null); if (t !== 'select' && t !== 'paste') setSel(null); }, []);
  const setView = (v: View) => { setViewRaw(v); setLayer(0); setCorner(null); };
  const say = (t: string) => { setMsg(t); window.clearTimeout((say as any).t); (say as any).t = window.setTimeout(() => setMsg(''), 5000); };

  useEffect(() => {
    if (!version) return;
    const t = window.setTimeout(() => { if (!saveLocal(id, build)) say("This browser couldn't save the build. Use Save file to keep it."); }, 500);
    return () => clearTimeout(t);
  }, [version, id, build]);

  const open = (nid: string, name: string, size: Vec, cells: Map<number, any>, guide = '') => { saveLocal(id, build); setId(nid); setSel(null); setCorner(null); setLayer(0); setClip(false); build.replace(name, size, cells, guide); setSide(guide ? 'guide' : 'layer'); setTab('3d'); history.replaceState(null, '', '/build?id=' + nid); setDialog(null); };
  const pickBlock = (p: Vec) => { const c = build.get(...p); if (c) { setBrush({ id: c.id, f: c.f, h: isPair(BLOCK.get(c.id)) ? 0 : c.h }); setToolRaw('place'); } };

  const act = (hit: Hit, erase: boolean) => {
    if (erase || tool === 'erase') { if (hit.block) put(build, brush, hit.cell, undefined); return; }
    if (tool === 'pick') return pickBlock(hit.cell);
    if (tool === 'paint') { if (hit.block) put(build, brush, hit.cell, brushCell(brush)); return; }
    if (tool === 'fill') { if (hit.block) flood(build, brush, hit.cell, null); return; }
    if (tool === 'paste') { if (clipb) paste(build, clipb, hit.next); return; }
    if (tool === 'place') {
      // Never overwrite the block you clicked when there is no room beside it.
      if (hit.block && hit.next.every((v, i) => v === hit.cell[i])) return say('That is the edge of the build. Make it bigger with Size.');
      put(build, brush, hit.next, brushCell(brush)); setLayer(layerOf(build.size, view, hit.next)); return;
    }
    const at = tool === 'select' && hit.block ? hit.cell : hit.next;
    if (!corner) { setCorner(at); return; }
    const [lo, hi] = span(build, corner, at, 'y', brush.depth); setCorner(null);
    if (tool === 'box') fillBox(build, brush, lo, hi); else setSel([lo, hi]);
  };
  const point = (p: Vec, erase: boolean) => {
    if (erase || tool === 'erase') return put(build, brush, p, undefined);
    if (tool === 'place') return put(build, brush, p, brushCell(brush));
    if (tool === 'paint') { if (build.get(...p)) put(build, brush, p, brushCell(brush)); return; }
    if (tool === 'fill') return flood(build, brush, p, view.axis);
    if (tool === 'pick') return pickBlock(p);
    if (tool === 'paste' && clipb) paste(build, clipb, p);
  };
  const rect = (a: Vec, b: Vec) => { const [lo, hi] = span(build, a, b, view.axis, brush.depth, !!view.from); if (tool === 'box') fillBox(build, brush, lo, hi); else setSel([lo, hi]); };
  const doCopy = (cut: boolean) => { if (!sel) return; setClipb(copy(build, ...sel)); if (cut) clear(build, ...sel); setSel(null); setToolRaw('paste'); };

  const keys = useRef<(e: KeyboardEvent) => void>(() => {});
  keys.current = (e) => {
    if (dialog || (e.target as HTMLElement).closest?.('input,select,textarea,dialog')) return;
    const k = e.key.toLowerCase(), cmd = e.ctrlKey || e.metaKey;
    if (cmd) {
      if (k === 'z') { e.preventDefault(); e.shiftKey ? build.redo() : build.undo(); } else if (k === 'y') { e.preventDefault(); build.redo(); }
      else if (k === 'c' && sel) { e.preventDefault(); doCopy(false); } else if (k === 'x' && sel) { e.preventDefault(); doCopy(true); }
      else if (k === 'v' && clipb) { e.preventDefault(); setToolRaw('paste'); } else if (k === 'p') { e.preventDefault(); setDialog('print'); }
      return;
    }
    if (e.altKey) return;
    const t = TOOLS.find((x) => x[2].toLowerCase() === k);
    if (t) setTool(t[0]); else if (k === 'r') setBrush({ f: (brush.f + 1) & 3 }); else if (k === 'f') { const n = settings(BLOCK.get(brush.id)!).length || 1; setBrush({ h: (brush.h + 1) % n }); }
    else if (k === '[') setLayer(Math.max(0, layer - 1)); else if (k === ']') setLayer(Math.min(n - 1, layer + 1));
    else if (k === 'escape') { setCorner(null); setSel(null); if (tool === 'paste') setToolRaw('place'); }
    else if ((k === 'delete' || k === 'backspace') && sel) { clear(build, ...sel); setSel(null); }
  };
  useEffect(() => { const f = (e: KeyboardEvent) => keys.current(e); window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f); }, []);

  const guide = PROJECT.get(build.guide)?.guide;
  const placeAt = useMemo(() => (PROJECT.get(build.guide)?.places ? new Map(PLACES.map((p) => [p.pos.join(), `${p.code}: ${p.item[1]}`])) : null), [build.guide]);
  const all = useMemo(() => countBlocks(build.cells.values()), [version, build]);
  const here = useMemo(() => countBlocks(layerCells(build, view, layer).map((q) => q.c)), [version, build, view, layer]);
  const readFile = async (f?: File) => { if (!f) return; try { const s = parseSaved(JSON.parse(await f.text())); open(newId(), s.name, s.size, s.cells, s.guide); if (s.unknown) say(`${s.unknown} blocks in this file are not known here and were left out.`); } catch { say('That file is not a BlockLayers build.'); } };
  const closePrint = useCallback(() => setDialog(null), []);
  const tip = tool === 'paste' ? 'Click where the copy should go. Esc stops pasting.' : (tool === 'box' || tool === 'select') && corner ? 'Now click the opposite corner.' : TOOLS.find((t) => t[0] === tool)![3];

  return (
    <>
      <div className="app" data-tab={tab}>
        <header className="top">
          <a className="logo" href="/" title="All projects" onClick={() => saveLocal(id, build)}>BlockLayers</a>
          <input className="name" aria-label="Build name" maxLength={80} value={build.name} onChange={(e) => build.rename(e.target.value)} />
          <nav className="wrap">
            <a className="btn dark" href="/" onClick={() => saveLocal(id, build)}>All projects</a>
            <button className="btn dark" onClick={() => setDialog('builds')}>Builds</button>
            <button className="btn dark" onClick={() => setDialog('size')}>Size {build.size.join('×')}</button>
            <button className="btn dark" onClick={() => download(build.save())}>Save file</button>
            <button className="btn go" onClick={() => setDialog('print')}>Print layers</button>
          </nav>
        </header>
        <div className="tools" role="toolbar" aria-label="Tools">
          <div className="group">{TOOLS.map(([t, l, k, d]) => <button key={t} className="btn" aria-pressed={tool === t} title={`${d} (${k})`} onClick={() => setTool(t)}>{l}</button>)}{clipb && <button className="btn" aria-pressed={tool === 'paste'} onClick={() => setTool('paste')}>Paste</button>}</div>
          <div className="group"><button className="btn" disabled={!build.canUndo} onClick={() => build.undo()}>Undo</button><button className="btn" disabled={!build.canRedo} onClick={() => build.redo()}>Redo</button></div>
          {(tool === 'box' || tool === 'select') && <div className="group"><label className="inline">{side === 'layer' && view.axis !== 'y' ? 'Height or depth' : 'Height'}<input className="field num" type="number" min={1} max={64} value={brush.depth} onChange={(e) => setBrush({ depth: Math.max(1, Math.min(64, Math.round(Number(e.target.value)) || 1)) })} /></label>{tool === 'box' && <label className="check"><input type="checkbox" checked={brush.hollow} onChange={(e) => setBrush({ hollow: e.target.checked })} />Walls only</label>}</div>}
          {sel && <div className="group"><button className="btn" onClick={() => doCopy(false)}>Copy</button><button className="btn" onClick={() => doCopy(true)}>Move</button><button className="btn" onClick={() => { clear(build, ...sel); setSel(null); }}>Delete</button></div>}
          {tool === 'paste' && clipb && <div className="group"><button className="btn" onClick={() => setClipb(turnClip(clipb, 'turn'))}>Turn</button><button className="btn" onClick={() => setClipb(turnClip(clipb, 'mirrorX'))}>Flip east–west</button><button className="btn" onClick={() => setClipb(turnClip(clipb, 'mirrorZ'))}>Flip north–south</button></div>}
          {tool !== 'paste' && tool !== 'select' && <div className="group"><span className="inline">Mirror</span><button className="btn" aria-pressed={brush.mirrorX} title="Also build on the other side, east to west" onClick={() => setBrush({ mirrorX: !brush.mirrorX })}>X</button><button className="btn" aria-pressed={brush.mirrorZ} title="Also build on the other side, north to south" onClick={() => setBrush({ mirrorZ: !brush.mirrorZ })}>Z</button></div>}
          <p className="tip" role="status">{msg || tip}</p>
        </div>
        <main className="work">
          <div className="pane blocks"><Palette brush={brush} set={setBrush} recent={recent} /></div>
          <div className="pane three"><View3D build={build} version={version} view={view} layer={layer} clip={clip} tool={tool} corner={corner} depth={brush.depth} pasteSize={clipb?.size || null} selection={sel} onAct={act} onPick={(h) => h.block && pickBlock(h.cell)} /></div>
          <div className="pane right" data-side={side}>
            <div className="seg side-tabs"><button aria-pressed={side === 'layer'} onClick={() => setSide('layer')}>Layer</button><button aria-pressed={side === 'list'} onClick={() => setSide('list')}>Materials</button>{guide && <button aria-pressed={side === 'guide'} onClick={() => setSide('guide')}>Guide</button>}</div>
            {guide && <div className="guide-pane">{PROJECT.get(build.guide)?.places && <p className="to-list"><a className="btn go" href="/items" target="_blank">Where every item goes</a></p>}<GuideText guide={guide} /></div>}
            <div className="layer-pane">
              <div className="layer-ctl">
                <div className="row"><div className="seg axes" role="group" aria-label="Slice along">{(['y', 'x', 'z'] as Axis[]).map((a) => <button key={a} aria-pressed={view.axis === a} onClick={() => setView({ axis: a, from: 0 })}>{a.toUpperCase()}</button>)}</div>
                  <button className="btn" onClick={() => setView({ axis: view.axis, from: view.from ? 0 : 1 })} title="Start from the other end">{orderText(view)}</button></div>
                <div className="row slider"><button className="btn sq" aria-label="Previous layer" disabled={!layer} onClick={() => setLayer(layer - 1)}>‹</button><input type="range" min={0} max={n - 1} value={layer} aria-label="Layer" onChange={(e) => setLayer(Number(e.target.value))} /><button className="btn sq" aria-label="Next layer" disabled={layer >= n - 1} onClick={() => setLayer(layer + 1)}>›</button></div>
                <div className="row"><strong className="lnum">Layer {layer + 1}<span> of {n} · {view.axis.toUpperCase()}{layerCoord(build.size, view, layer) + 1}</span></strong><label className="check"><input type="checkbox" checked={ghost} onChange={(e) => setGhost(e.target.checked)} />Faint previous</label><label className="check"><input type="checkbox" checked={clip} onChange={(e) => setClip(e.target.checked)} />Hide later in 3D</label></div>
                <p className="note">{viewText(view)}</p>
              </div>
              <LayerView placeAt={placeAt} build={build} version={version} view={view} layer={layer} ghost={ghost} tool={tool} selection={sel} pasteSize={clipb?.size || null} onPoint={point} onRect={rect} />
            </div>
            <div className="list-pane"><h3>Layer {layer + 1}</h3>{here.length ? <Materials list={here} /> : <p className="note">This layer is empty.</p>}<h3>Whole build</h3>{all.length ? <Materials list={all} /> : <p className="note">Place a block to start the list.</p>}<p className="note legal">Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft.</p></div>
          </div>
        </main>
        <nav className="tabs" aria-label="Views">{([['3d', '3D'], ['layer', 'Layer'], ['blocks', 'Blocks'], ['list', 'Materials'], ...(guide ? [['guide', 'Guide']] : [])] as [Tab, string][]).map(([t, l]) => <button key={t} aria-pressed={tab === t} onClick={() => { setTab(t); if (t === 'layer' || t === 'list' || t === 'guide') setSide(t); }}>{l}</button>)}</nav>
        <input ref={file} type="file" accept=".json,application/json" hidden onChange={(e) => { readFile(e.target.files?.[0]); e.target.value = ''; }} />
      </div>
      {(dialog === 'builds' || dialog === 'size') && <BuildsDialog mode={dialog} build={build} current={id} onClose={() => setDialog(null)} onFile={() => { setDialog(null); file.current?.click(); }}
        onNew={(name, size) => open(newId(), name, [...size] as Vec, new Map())}
        onOpen={(i) => { if (i === id) return setDialog(null); saveLocal(id, build); const s = loadLocal(i); if (s) open(i, s.name, s.size, s.cells, s.guide); else say("That build couldn't be opened."); }}
        onResize={(s) => { build.resize(s); setSel(null); setCorner(null); setLayer(0); setDialog(null); }} />}
      {dialog === 'print' && <PrintDialog build={build} start={view} onClose={closePrint} />}
    </>
  );
}
