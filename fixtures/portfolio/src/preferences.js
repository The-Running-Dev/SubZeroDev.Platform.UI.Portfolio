// Portfolio's saved reading settings. The package supplies the controls and the controllers; the keys, storage and page are the site's.
import { useSyncExternalStore } from 'react';
import { createReaderModeController, createTextSizeController } from 'subzerodev-platform-ui-portfolio/browser';

export const textSizeModel = {
  version: 1, label: 'Text size', defaultChoiceId: 'standard',
  choices: [{ id: 'small', label: 'Small', scaleToken: 'small' }, { id: 'standard', label: 'Standard', scaleToken: 'standard' }, { id: 'large', label: 'Large', scaleToken: 'large' }],
};
export const readerModeModel = { version: 1, label: 'Reader mode', enabledLabel: 'Reader mode on', disabledLabel: 'Reader mode off', defaultEnabled: false };

const storage = { read: (key) => localStorage.getItem(key), write: (key, value) => localStorage.setItem(key, value), remove: (key) => localStorage.removeItem(key) };
const page = { setAttribute: (name, value) => document.documentElement.setAttribute(name, value), removeAttribute: (name) => document.documentElement.removeAttribute(name) };

let controllers;
/** One pair for the whole visit, because the router replaces the header on every page. */
const shared = () => (controllers ??= {
  textSize: createTextSizeController(textSizeModel, 'portfolio-text-size', storage, page),
  readerMode: createReaderModeController(readerModeModel, 'portfolio-reader-mode', storage, page),
});

/** The server and the first browser render show the default; the saved value follows. */
function usePreference(name, initial) {
  const value = useSyncExternalStore((listener) => shared()[name].subscribe(listener), () => shared()[name].get(), () => initial);
  return [value, (next) => shared()[name].set(next)];
}
export const useTextSize = () => usePreference('textSize', textSizeModel.defaultChoiceId);
export const useReaderMode = () => usePreference('readerMode', readerModeModel.defaultEnabled);
