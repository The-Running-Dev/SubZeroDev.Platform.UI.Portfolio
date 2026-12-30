// Portfolio's header: Masthead holds the identity and the SubZeroDev row, and Docusaurus's own navbar is the page navigation.
import React, { useEffect, useRef } from 'react';
import Link from '@docusaurus/Link';
import { useColorMode } from '@docusaurus/theme-common';
import { useNavbarMobileSidebar } from '@docusaurus/theme-common/internal';
import NavbarContent from '@theme/Navbar/Content';
import NavbarLayout from '@theme/Navbar/Layout';
import { Masthead } from 'subzerodev-platform-ui-masthead/react';
import { ecosystem, ecosystemLabel } from 'subzerodev-platform-ui-masthead/presets/subzerodev';
import 'subzerodev-platform-ui-masthead/masthead.css';
import 'subzerodev-platform-ui-masthead/presets/subzerodev.css';
import { TextSizeControl, ThemeToggle } from 'subzerodev-platform-ui-portfolio/blocks';
import { textSizeModel, useTextSize } from '../../preferences';

const linkAs = ({ children, ...link }) => <Link {...link}>{children}</Link>;
const themeLabels = { light: 'Light theme. Switch to dark', dark: 'Dark theme. Switch to light' };

function ReadingControls() {
  const { colorMode, setColorMode } = useColorMode();
  const [textSize, setTextSize] = useTextSize();
  return (
    <div className="reading-controls" role="group" aria-label="Reading preferences">
      <TextSizeControl model={textSizeModel} value={textSize} onChange={setTextSize} presentation="cycle" />
      <ThemeToggle value={colorMode} labels={themeLabels} onChange={setColorMode} />
    </div>
  );
}

/** Docusaurus opens and closes the phone menu. Moving the focus in, keeping it there and giving it back is added here. */
function useMenuFocus(header) {
  const { shown, toggle } = useNavbarMobileSidebar();
  useEffect(() => {
    if (!shown) return undefined;
    const menu = header.current.querySelector('.navbar-sidebar');
    const stops = () => Array.from(menu.querySelectorAll('button, a[href]')).filter((element) => element.getClientRects().length > 0 && !element.closest('[inert]'));
    const onKeyDown = (event) => {
      if (event.key === 'Escape') toggle();
      if (event.key !== 'Tab') return;
      const all = stops();
      const leaving = event.shiftKey ? all[0] : all.at(-1);
      if (document.activeElement !== leaving && menu.contains(document.activeElement)) return;
      event.preventDefault();
      (event.shiftKey ? all.at(-1) : all[0]).focus();
    };
    const frame = requestAnimationFrame(() => menu.querySelector('.navbar-sidebar__close').focus());
    document.addEventListener('keydown', onKeyDown);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('keydown', onKeyDown);
      header.current?.querySelector('.navbar__toggle')?.focus();
    };
  }, [shown, toggle]);
}

export default function Navbar() {
  const header = useRef(null);
  useMenuFocus(header);
  return (
    <div ref={header}>
      <Masthead
        brand={{ text: 'SubZeroDev Portfolio', href: '/' }}
        meta="Professional uncertainty since 2026."
        slogan="Well… Why not?"
        ecosystem={ecosystem.map((entry) => ({ ...entry, current: entry.label === 'Portfolio' }))}
        labels={{ ecosystem: ecosystemLabel }}
        linkAs={linkAs}
        aside={<ReadingControls />}
        nav={<NavbarLayout><NavbarContent /></NavbarLayout>}
      />
    </div>
  );
}
