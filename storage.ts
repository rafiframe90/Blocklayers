import { parseSaved, type Build, type Saved } from './build';
const LIST = 'blocklayers:list', ONE = 'blocklayers:build:', LAST = 'blocklayers:last';
export interface Entry { id: string; name: string; at: number; blocks: number }
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export function listBuilds(): Entry[] { try { return JSON.parse(localStorage.getItem(LIST) || '[]'); } catch { return []; } }
/** Returns false when the browser has no room or blocks storage. */
export function saveLocal(id: string, b: Build): boolean {
  try {
    localStorage.setItem(ONE + id, JSON.stringify(b.save()));
    localStorage.setItem(LIST, JSON.stringify([{ id, name: b.name, at: Date.now(), blocks: b.cells.size }, ...listBuilds().filter((e) => e.id !== id)]));
    localStorage.setItem(LAST, id); return true;
  } catch { return false; }
}
export function loadLocal(id: string) { try { const s = localStorage.getItem(ONE + id); return s ? parseSaved(JSON.parse(s)) : null; } catch { return null; } }
export function removeLocal(id: string) { try { localStorage.removeItem(ONE + id); localStorage.setItem(LIST, JSON.stringify(listBuilds().filter((e) => e.id !== id))); } catch {} }
export const lastId = () => { try { return localStorage.getItem(LAST); } catch { return null; } };
export function download(s: Saved) {
  const a = document.createElement('a'), u = URL.createObjectURL(new Blob([JSON.stringify(s)], { type: 'application/json' }));
  a.href = u; a.download = (s.name.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'build') + '.blocklayers.json'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000);
}
