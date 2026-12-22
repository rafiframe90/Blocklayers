import { BLOCK } from '@/lib/blocks';
import { stacks, type Count } from '@/lib/build';
import { blockIcon } from '@/lib/draw';
export default function Materials({ list, codes }: { list: Count[]; codes?: Map<string, string> }) {
  return (
    <ul className="mats">{list.map(({ id, n }) => (
      <li key={id}>{codes && <b className="code">{codes.get(id)}</b>}<img src={blockIcon(id)} alt="" /><span className="mname">{BLOCK.get(id)!.name}</span><span className="mnum">{n}{stacks(n) && <small>{stacks(n)}</small>}</span></li>
    ))}</ul>
  );
}
