// This site's reading settings. The keys, the storage and the theme are its own; the package keeps the two settings it defines.
import { createReaderModeController, createTextSizeController } from 'subzerodev-platform-ui-portfolio/browser';

export const textSizeModel = { version: 1, label: 'Letter size', defaultChoiceId: 'regular', choices: [{ id: 'regular', label: 'Regular', scaleToken: 'regular' }, { id: 'big', label: 'Big', scaleToken: 'big' }] };
export const readerModeModel = { version: 1, label: 'Plain reading', enabledLabel: 'Plain reading', disabledLabel: 'Plain reading', defaultEnabled: false };

const storage = { read: (key) => localStorage.getItem(key), write: (key, value) => localStorage.setItem(key, value), remove: (key) => localStorage.removeItem(key) };
const page = document.documentElement;
const attributes = { setAttribute: (name, value) => page.setAttribute(name, value), removeAttribute: (name) => page.removeAttribute(name) };

export const textSize = createTextSizeController(textSizeModel, 'mira-letters', storage, attributes);
export const readerMode = createReaderModeController(readerModeModel, 'mira-plain', storage, attributes);

/** The theme is wholly this site's: index.html applies the saved one before the first paint. */
const listeners = new Set();
export const theme = {
  get: () => page.dataset.theme ?? 'light',
  set: (value) => {
    page.dataset.theme = value;
    try { localStorage.setItem('mira-theme', value); } catch { /* The choice then lasts for this page. */ }
    for (const listener of listeners) listener();
  },
  subscribe: (listener) => { listeners.add(listener); return () => listeners.delete(listener); },
};
