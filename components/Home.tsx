'use client';
import { useEffect, useState } from 'react';
import { Build } from '@/lib/build';
import { PROJECT, PROJECTS, type Project } from '@/lib/projects';
import { listBuilds, loadLocal, removeLocal, type Entry } from '@/lib/storage';

const GROUPS: Project['group'][] = ['Redstone', 'Farms', 'Buildings'];
const sizeText = (s: number[]) => `${s[0]} × ${s[1]} × ${s[2]}`;

export default function Home() {
  const [pics, setPics] = useState<Record<string, string>>({}), [mine, setMine] = useState<Entry[]>([]), [sure, setSure] = useState('');
  useEffect(() => {
    let stop = false; const list = listBuilds(); setMine(list);
    (async () => {
      const { Camera3D } = await import('@/lib/scene'); let cam: InstanceType<typeof Camera3D>;
      try { cam = new Camera3D(720, 480, null); } catch { return; }
      const shoot = async (id: string, b: Build, look: Project['look']) => { if (stop) return; const src = cam.shot(b, null, look); setPics((p) => ({ ...p, [id]: src })); await new Promise((r) => setTimeout(r)); };
      for (const p of PROJECTS) { if (p.hidden) continue; const b = new Build(); b.replace(p.name, p.size, p.cells()); await shoot(p.id, b, p.look); }
      for (const e of list.slice(0, 12)) { const s = loadLocal(e.id); if (!s) continue; const b = new Build(); b.replace(s.name, s.size, s.cells); await shoot(e.id, b, PROJECT.get(s.guide)?.look || 'corner'); }
      cam.destroy();
    })();
    return () => { stop = true; };
  }, []);
  const pic = (id: string) => <span className="pic">{pics[id] && <img src={pics[id]} alt="" />}</span>;
  return (
    <div className="home">
      <header className="top"><span className="logo">BlockLayers</span><nav className="wrap"><a className="btn dark" href="/items">Where every item goes</a><a className="btn go" href="/build?new=1">New empty build</a></nav></header>
      <main>
        <div className="intro"><h1>Build it in 3D. Print every layer.</h1><p>Pick a project, change it how you like, then print it floor by floor or slice by slice. The redstone and farms are made for Bedrock Edition.</p></div>
        {mine.length > 0 && <section><h2>Your builds</h2><div className="cards small">{mine.map((e) => (
          <article key={e.id}><a href={`/build?id=${e.id}`}>{pic(e.id)}<strong>{e.name}</strong><small>{e.blocks} blocks · {new Date(e.at).toLocaleDateString()}</small></a>
            <button className="btn small" aria-label={`Delete ${e.name}`} onClick={() => { if (sure === e.id) { removeLocal(e.id); setMine(listBuilds()); } else setSure(e.id); }}>{sure === e.id ? 'Delete for good' : 'Delete'}</button></article>))}</div></section>}
        {GROUPS.map((g) => <section key={g}><h2>{g}</h2><div className="cards">{PROJECTS.filter((p) => p.group === g && !p.hidden).map((p) => (
          <article key={p.id}><a href={`/build?project=${p.id}`}>{pic(p.id)}<strong>{p.name}</strong><span>{p.text}</span><small>{sizeText(p.size)} blocks{g === 'Buildings' ? '' : ' · Bedrock Edition'}</small></a></article>))}</div></section>)}
      </main>
      <footer className="note">Your builds are saved in this browser only. Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft.</footer>
    </div>
  );
}
