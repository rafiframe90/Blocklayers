'use client';
import { useDeferredValue, useMemo, useState } from 'react';
import { PLACES, SIDES, turnName, type Place } from '@/lib/places';

export function placeText(p: Place) {
  const w = `${SIDES[p.side].name} side, place ${p.n}`;
  return p.floor ? `Turn ${p.floor} of the spiral, ${w}` : `Cellar, ${w}, row ${p.code.slice(-1)} (A is the top)`;
}
const setup = (p: Place) => (p.how === 'hand' ? 'By hand' : p.how === 'rare' ? 'By hand (rare)' : `Sorts itself: ${p.fill}`);

export default function Items() {
  const [q, setQ] = useState(''), [floor, setFloor] = useState('all'), words = useDeferredValue(q).trim().toLowerCase();
  const list = useMemo(() => PLACES.filter((p) => (floor === 'all' || String(p.floor) === floor) && words.split(/\s+/).every((w) => (p.item[1] + ' ' + p.item[3] + ' ' + p.code).toLowerCase().includes(w))), [words, floor]);
  const groups = useMemo(() => { const m = new Map<string, Place[]>(); for (const p of list) { const k = `${p.floor}|${p.item[3]}`; m.set(k, [...(m.get(k) || []), p]); } return [...m]; }, [list]);
  return (
    <div className="home items">
      <header className="top"><a className="logo" href="/">BlockLayers</a><nav className="wrap"><a className="btn dark" href="/">All projects</a><a className="btn dark" href="/build?project=storage-dragon">Open the dragon tower</a><button className="btn go" onClick={() => window.print()}>Print this list</button></nav></header>
      <main>
        <div className="intro"><h1>Where every item goes</h1><p>All {PLACES.length.toLocaleString('en')} items you can have in survival, Bedrock 26.70, with their place in the dragon tower.</p></div>
        <div className="find"><input className="field" type="search" autoFocus placeholder="Search, for example oak stairs" aria-label="Search items" value={q} onChange={(e) => setQ(e.target.value)} />
          <select className="field" aria-label="Turn" value={floor} onChange={(e) => setFloor(e.target.value)}><option value="all">The whole spiral</option>{[1, 2, 3, 4, 5, 6, 7].map((f) => <option key={f} value={f}>Turn {f}: {turnName(f)}</option>)}<option value="0">Cellar shelves</option></select><span className="note" role="status">{list.length} items</span></div>
        <details className="key" open><summary>How to read a place</summary><p><b>2-E-07</b> means turn 2 of the spiral, east side, place 7. Turn 1 starts in the garden. Count the places as you walk up, starting again at each side: north, east, south, west. <b>C-S-12-A</b> is a cellar shelf: south side, column 12, row A (A is the top, D is the bottom).</p><p><b>Sorts itself: 41</b> means you put 41 of that item in the first slot of the upper hopper, and 1 renamed junk item in each of the other 4 slots. Things that stack to 16 need 10.</p><p><b>Rare</b> things have a place, but you will not have 41 of them. Block the upper hopper with 5 renamed junk items and put them in the barrel yourself.</p></details>
        {!list.length && <p>Nothing found for “{q}”. Try a shorter word.</p>}
        {groups.map(([k, ps]) => { const f = Number(k.split('|')[0]); return (
          <section key={k}><h2>{ps[0].item[3]} <small>{f ? `Turn ${f}` : 'Cellar shelves'}</small></h2>
            <table><thead><tr><th>Item</th><th>Place</th><th>Setting up</th></tr></thead><tbody>{ps.map((p) => <tr key={p.code} title={placeText(p)}><td>{p.item[1]}</td><td><b>{p.code}</b>{p.bulk && <span> or bulk {p.bulk}</span>}</td><td>{setup(p)}</td></tr>)}</tbody></table></section>); })}
      </main>
    </div>
  );
}
