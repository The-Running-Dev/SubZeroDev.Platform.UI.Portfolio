// This site's header: its own name, colours, pages and phone menu around Masthead.
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Masthead } from 'subzerodev-platform-ui-masthead/react';
import 'subzerodev-platform-ui-masthead/masthead.css';
import { ReaderModeControl, TextSizeControl, ThemeToggle } from 'subzerodev-platform-ui-portfolio/blocks';
import { readerMode, readerModeModel, textSize, textSizeModel, theme } from './preferences.mjs';
import { route, url, workPath } from './routes.mjs';
import './header.css';

const pages = [{ path: '/', label: 'Studio' }, { path: workPath, label: 'Work' }, { path: '/profile', label: 'Profile' }, { path: '/about', label: 'About' }];
const useValue = (store) => useSyncExternalStore(store.subscribe, store.get);

function Settings() {
  return (
    <div className="settings" role="group" aria-label="Reading settings">
      <TextSizeControl model={textSizeModel} value={useValue(textSize)} onChange={textSize.set} />
      <ReaderModeControl model={readerModeModel} enabled={useValue(readerMode)} onChange={readerMode.set} />
      <ThemeToggle value={useValue(theme)} labels={{ light: 'Use dark colours', dark: 'Use light colours' }} onChange={theme.set} />
    </div>
  );
}

function Navigation() {
  const [open, setOpen] = useState(false);
  const button = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', onKeyDown);
    return () => { document.removeEventListener('keydown', onKeyDown); button.current?.focus(); };
  }, [open]);
  return (
    <nav aria-label="Studio pages" className="pages" data-open={open}>
      <button ref={button} type="button" className="pages-button" aria-expanded={open} aria-controls="pages" onClick={() => setOpen(!open)}>Menu</button>
      <ul id="pages">{pages.map(({ path, label }) => <li key={path}><a href={url(path)} aria-current={route() === path ? 'page' : undefined}>{label}</a></li>)}</ul>
    </nav>
  );
}

export const Header = () => <Masthead brand={{ text: 'Mira Vale', href: url('/') }} slogan="Identity and lettering" nav={<Navigation />} aside={<Settings />} />;
