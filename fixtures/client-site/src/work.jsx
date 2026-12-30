import { useEffect, useState, useSyncExternalStore } from 'react';
import { genericProjectsPolicyV1, Projects } from 'subzerodev-platform-ui-portfolio';
import { createProjectsLocationController } from 'subzerodev-platform-ui-portfolio/browser';
import { workLabels, workModel, workPolicy } from './mapping.mjs';
import { bundledRecords } from './source.mjs';

/** This site has no router, so the browser's own history is the location. */
const historyPort = {
  read: () => location.pathname + location.search + location.hash,
  write: ({ url, method }) => { history[method === 'push' ? 'pushState' : 'replaceState'](null, '', url); (window.__portWrites ??= []).push({ url, method }); },
  subscribe: (listener) => { addEventListener('popstate', listener); return () => removeEventListener('popstate', listener); },
};

function Catalog({ controller, model, policy }) {
  const query = useSyncExternalStore(controller.subscribe, controller.get);
  return <Projects model={model} query={query} policy={policy} onAction={controller.dispatch} labels={workLabels} showSort={false} />;
}

export function Work({ settings }) {
  const [ready, setReady] = useState();
  useEffect(() => {
    const model = workModel(bundledRecords(settings.bundled));
    const policy = workPolicy(genericProjectsPolicyV1);
    const controller = createProjectsLocationController({ model, policy, port: historyPort, onError: (error) => { (window.__clientErrors ??= []).push(error.code); } });
    setReady({ controller, model, policy });
    return controller.dispose;
  }, []);
  return ready ? <Catalog {...ready} /> : <p>Loading</p>;
}
