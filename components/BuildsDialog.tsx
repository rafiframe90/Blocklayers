'use client';
import { useEffect, useRef, useState } from 'react';
import { MAX, type Build, type Vec } from '@/lib/build';
import { SAMPLES } from '@/lib/samples';
import { listBuilds, removeLocal } from '@/lib/storage';

interface Props { mode: 'builds' | 'size'; build: Build; current: string; onClose: () => void; onNew: (name: string, size: Vec, sample?: number) => void; onOpen: (id: string) => void; onFile: () => void; onResize: (s: Vec) => void }
export default function BuildsDialog(p: Props) {
  const ref = useRef<HTMLDialogElement>(null), [size, setSize] = useState<string[]>(p.mode === 'size' ? p.build.size.map(String) : ['16', '16', '16']);
  const [list, setList] = useState(listBuilds), [sure, setSure] = useState<string | null>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  const vec = size.map((s) => Math.round(Number(s))) as Vec, ok = vec.every((v) => v >= 1 && v <= MAX), lost = p.mode === 'size' && ok ? p.build.outside(vec) : 0;
  const fields = <div className="sizes">{['Wide (X)', 'Tall (Y)', 'Deep (Z)'].map((l, i) => <label key={l}>{l}<input className="field num" type="number" min={1} max={MAX} value={size[i]} onChange={(e) => setSize(size.map((v, j) => (j === i ? e.target.value : v)))} /></label>)}</div>;
  return (
    <dialog ref={ref} className="dlg" onClose={p.onClose} onClick={(e) => { if (e.target === ref.current) p.onClose(); }}>
      <div className="dlg-in">
        <div className="print-head"><h2>{p.mode === 'size' ? 'Build size' : 'Builds'}</h2><button className="btn" onClick={p.onClose}>Close</button></div>
        {p.mode === 'size' ? <>{fields}<p className="note">{ok ? (lost ? `${lost} blocks are outside this size and will be removed. This can't be undone.` : 'Blocks keep their place. Space is added or removed on the east, top and south sides.') : `Each side can be 1 to ${MAX} blocks.`}</p><button className="btn go" disabled={!ok} onClick={() => p.onResize(vec)}>{lost ? 'Resize and remove blocks' : 'Resize'}</button></> : <>
          <h3>Start new</h3>{fields}{!ok && <p className="note">Each side can be 1 to {MAX} blocks.</p>}
          <div className="wrap"><button className="btn go" disabled={!ok} onClick={() => p.onNew('My build', vec)}>New empty build</button>{SAMPLES.map((s, i) => <button key={s.name} className="btn" onClick={() => p.onNew(s.name, s.size, i)}>{s.name}</button>)}</div>
          <h3>Saved in this browser</h3>
          <ul className="saved">{list.map((e) => <li key={e.id}><button className="open" onClick={() => p.onOpen(e.id)}><strong>{e.name}{e.id === p.current ? ' (open now)' : ''}</strong><small>{e.blocks} blocks · {new Date(e.at).toLocaleString()}</small></button>
            {e.id !== p.current && <button className="btn small" onClick={() => { if (sure === e.id) { removeLocal(e.id); setList(listBuilds()); } else setSure(e.id); }}>{sure === e.id ? 'Delete for good' : 'Delete'}</button>}</li>)}</ul>
          <button className="btn" onClick={p.onFile}>Open a file</button>
        </>}
      </div>
    </dialog>
  );
}
