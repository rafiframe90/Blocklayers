import type { Metadata } from 'next';
import Items from '@/components/Items';
export const metadata: Metadata = { title: 'Where every item goes: BlockLayers' };
export default function Page() { return <Items />; }
