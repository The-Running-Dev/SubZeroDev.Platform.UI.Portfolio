// Portfolio's live header has no reader-mode control, so this site offers it at the foot of the page.
import React from 'react';
import { ReaderModeControl } from 'subzerodev-platform-ui-portfolio/blocks';
import { readerModeModel, useReaderMode } from '../../preferences';

export default function Footer() {
  const [enabled, setEnabled] = useReaderMode();
  return <footer className="site-footer"><ReaderModeControl model={readerModeModel} enabled={enabled} onChange={setEnabled} /></footer>;
}
