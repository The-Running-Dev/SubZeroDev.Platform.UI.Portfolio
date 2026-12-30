// Shared by the composable UI tests: the recorded inputs, a fake address bar and a server renderer.
import { readFile } from "node:fs/promises";
import { renderToStaticMarkup } from "react-dom/server";
import React from "react";

const fixtures = new URL("../fixtures/", import.meta.url);
export const recorded = async (path) => JSON.parse(await readFile(new URL(path, fixtures), "utf8"));
export const clock = { now: "2025-08-15T12:00:00Z", timeZone: "UTC" };
export const render = (component, props) => renderToStaticMarkup(React.createElement(component, props));
export const text = (value) => ({ kind: "text", value });
export const clone = (value) => structuredClone(value);
/** Calls the component and collects every element below it whose type is in `types`. A project card holds state, so it is not called. */
export function elementsOf(element, types, found = []) {
  if (Array.isArray(element)) { for (const child of element) elementsOf(child, types, found); return found; }
  if (element === null || typeof element !== "object") return found;
  if (types.includes(element.type)) found.push(element.type);
  if (element.type.name === "ProjectCard") return found;
  if (typeof element.type === "function") elementsOf(element.type(element.props), types, found); else elementsOf(element.props?.children, types, found);
  return found;
}

/** An address bar with history, a port over it, and timers that run only when told. */
export function fakeBrowser(url) {
  const entries = [url];
  let at = 0;
  let time = 0;
  const listeners = new Set();
  const timers = new Set();
  const writes = [];
  const changed = () => { for (const listener of [...listeners]) listener(); };
  const put = (next, method) => { if (method === "push") { entries.splice(at + 1); entries.push(next); at += 1; } else entries[at] = next; };
  return {
    port: { read: () => entries[at], write: ({ url: next, method }) => { put(next, method); writes.push({ method, atMs: time, url: next }); }, subscribe: (listener) => { listeners.add(listener); return () => listeners.delete(listener); } },
    scheduler: { schedule: (callback, delayMs) => { const timer = { callback, due: time + delayMs }; timers.add(timer); return () => timers.delete(timer); } },
    advance: (ms) => { const end = time + ms; for (const timer of [...timers].filter((item) => item.due <= end).sort((a, b) => a.due - b.due)) { if (!timers.delete(timer)) continue; time = timer.due; timer.callback(); } time = end; },
    go: (step) => { at += step; changed(); },
    visit: (next) => { put(next, "push"); changed(); },
    openDocument: (next) => { listeners.clear(); timers.clear(); entries[at] = next; },
    url: () => entries[at], now: () => time, writes, pending: () => timers.size, listeners: () => listeners.size, entries,
  };
}
