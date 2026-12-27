'use client';
import { useDeferredValue, useMemo, useState } from 'react';
import { PLACES, floorName, type Place } from '@/lib/places';

const HALL: Record<string, string> = { WN: 'west hall, north wall', WS: 'west hall, south wall', EN: 'east hall, north wall', ES: 'east hall, south wall' };
export function placeText(p: Place) {
  const [f, r, n, row] = p.code.split('-');
  return f === 'B' ? `Basement, ${HALL[r]}, ${Number(n)} from the middle, ${{ A: 'top', B: 'middle', C: 'bottom' }[row]} barrel` : `Floor ${f}, ${HALL[r]}, ${Number(n)} from the middle`;
}
const setup = (p: Place) => (p.how === 'hand' ? 'By hand' : p.how === 'rare' ? 'By hand (rare)' : `Sorts itself: ${p.fill}`);

export default function Items() {
  const [q, setQ] = useState(''), [floor, setFloor] = useState('all'), words = useDeferredValue(q).trim().toLowerCase();
  const list = useMemo(() => PLACES.filter((p) => (floor === 'all' || String(p.floor) === floor) && words.split(/\s+/).every((w) => (p.item[1] + ' ' + p.item[3] + ' ' + p.code).toLowerCase().includes(w))), [words, floor]);
  const groups = useMemo(() => { const m = new Map<string, Place[]>(); for (const p of list) { const k = `${p.floor}|${p.item[3]}`; m.set(k, [...(m.get(k) || []), p]); } return [...m]; }, [list]);
  return (
    <div className="home items">
      <header className="top"><a className="logo" href="/">BlockLayers</a><nav className="wrap"><a className="btn dark" href="/">All projects</a><a className="btn dark" href="/build?project=storage-tower">Open the storage tower</a><button className="btn go" onClick={() => window.print()}>Print this list</button></nav></header>
      <main>
        <div className="intro"><h1>Where every item goes</h1><p>All {PLACES.length.toLocaleString('en')} items you can have in survival, Bedrock 26.70, with their place in the storage tower.</p></div>
        <div className="find"><input className="field" type="search" autoFocus placeholder="Search, for example oak stairs" aria-label="Search items" value={q} onChange={(e) => setQ(e.target.value)} />
          <select className="field" aria-label="Floor" value={floor} onChange={(e) => setFloor(e.target.value)}><option value="all">Every floor</option>{[1, 2, 3, 4, 5, 6, 7].map((f) => <option key={f} value={f}>Floor {f}: {floorName(f)}</option>)}<option value="0">Basement shelves</option></select><span className="note" role="status">{list.length} items</span></div>
        <details className="key" open><summary>How to read a place</summary><p><b>2-WN-07</b> means floor 2, west hall, north wall, place 7. Count from the middle of the building. <b>B-ES-12-A</b> is a basement shelf: east hall, south wall, column 12, top barrel (B is middle, C is bottom).</p><p><b>Sorts itself: 41</b> means you put 41 of that item in the first slot of the upper hopper, and 1 renamed junk item in each of the other 4 slots. Things that stack to 16 need 10.</p><p><b>Rare</b> things have a place, but you will not have 41 of them. Block the upper hopper with 5 renamed junk items and put them in the barrel yourself.</p></details>
        {!list.length && <p>Nothing found for “{q}”. Try a shorter word.</p>}
        {groups.map(([k, ps]) => { const f = Number(k.split('|')[0]); return (
          <section key={k}><h2>{ps[0].item[3]} <small>{f ? `Floor ${f}` : 'Basement shelves'}</small></h2>
            <table><thead><tr><th>Item</th><th>Place</th><th>Setting up</th></tr></thead><tbody>{ps.map((p) => <tr key={p.code} title={placeText(p)}><td>{p.item[1]}</td><td><b>{p.code}</b>{p.bulk && <span> or bulk {p.bulk}</span>}</td><td>{setup(p)}</td></tr>)}</tbody></table></section>); })}
      </main>
    </div>
  );
}
