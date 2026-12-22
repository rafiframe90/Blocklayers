'use client';
import { useMemo, useState } from 'react';
import { BLOCK, BLOCKS, CATEGORIES, canFlip, canTurn, type Category } from '@/lib/blocks';
import { blockIcon } from '@/lib/draw';
import { FACING_NAME } from '@/lib/shapes';
import type { Brush } from './actions';

const flipWord: Record<string, [string, string]> = { stairs: ['Upright', 'Upside down'], slab: ['Bottom half', 'Top half'], trapdoor: ['Closed', 'Open'], log: ['Standing', 'Lying down'], lantern: ['On floor', 'Hanging'] };
export default function Palette({ brush, set, recent }: { brush: Brush; set: (b: Partial<Brush>) => void; recent: string[] }) {
  const [q, setQ] = useState(''), [cat, setCat] = useState<Category>('Wood');
  const list = useMemo(() => {
    const t = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return t.length ? BLOCKS.filter((b) => t.every((w) => (b.name + ' ' + b.cat).toLowerCase().includes(w))) : BLOCKS.filter((b) => b.cat === cat);
  }, [q, cat]);
  const b = BLOCK.get(brush.id)!;
  const Tile = ({ id }: { id: string }) => (
    <button className={'tile' + (id === brush.id ? ' on' : '')} aria-pressed={id === brush.id} title={BLOCK.get(id)!.name} aria-label={BLOCK.get(id)!.name} onClick={() => set({ id })}><img src={blockIcon(id)} alt="" draggable={false} /></button>
  );
  return (
    <section className="palette" aria-label="Blocks">
      <div className="current">
        <img src={blockIcon(b.id)} alt="" />
        <div><strong>{b.name}</strong>
          <div className="state">
            {canTurn(b) && <button className="btn small" onClick={() => set({ f: (brush.f + 1) & 3 })} title="Turn (R)">{b.shape === 'stairs' ? 'High side' : b.shape === 'front' ? 'Faces' : b.shape === 'log' ? 'Runs' : 'Edge'}: {b.shape === 'log' ? (brush.f % 2 ? 'E–W' : 'N–S') : FACING_NAME[brush.f]}</button>}
            {canFlip(b) && <button className="btn small" onClick={() => set({ h: brush.h ? 0 : 1 })} title="Flip (F)">{flipWord[b.shape][brush.h]}</button>}
          </div>
        </div>
      </div>
      <input className="field" type="search" placeholder="Search blocks" aria-label="Search blocks" value={q} onChange={(e) => setQ(e.target.value)} />
      {!q && <select className="field" aria-label="Block group" value={cat} onChange={(e) => setCat(e.target.value as Category)}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>}
      <div className="tiles">{list.map((x) => <Tile key={x.id} id={x.id} />)}{!list.length && <p className="note">No block called “{q}”. Try a shorter word.</p>}</div>
      {recent.length > 1 && <><h3>Recent</h3><div className="tiles recent">{recent.map((id) => <Tile key={id} id={id} />)}</div></>}
    </section>
  );
}
