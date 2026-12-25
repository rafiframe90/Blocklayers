import type { Guide } from '@/lib/projects';
export default function GuideText({ guide }: { guide: Guide }) {
  const list = (title: string, items: string[], numbered = false) => { const L = numbered ? 'ol' : 'ul'; return <section><h3>{title}</h3><L>{items.map((t) => <li key={t}>{t}</li>)}</L></section>; };
  return <div className="guide">{list('Before you start', guide.before)}{list('Build order', guide.steps, true)}{list('How it works', guide.how)}{list('Good to know', guide.tips)}{guide.credit && <p>{guide.credit.text} <a href={guide.credit.url} target="_blank" rel="noreferrer">{guide.credit.url.replace('https://www.', '')}</a></p>}</div>;
}
