import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/rubik';
import '@fontsource/pixelify-sans/600.css';
import './globals.css';

export const metadata: Metadata = {
  title: 'BlockLayers: plan Minecraft builds in 3D and print every layer',
  description: 'Build in 3D, slice it along X, Y or Z, and print each layer with building instructions.',
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#26331f' };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
