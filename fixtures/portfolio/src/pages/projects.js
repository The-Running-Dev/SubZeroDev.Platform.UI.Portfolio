import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { useHistory } from '@docusaurus/router';
import { Projects } from 'subzerodev-platform-ui-portfolio';
import { createProjectsLocationController } from 'subzerodev-platform-ui-portfolio/browser';
import { portfolioPolicy, projectsLabels, projectsModel } from '../adapter.mjs';
import { Page, renderLink, routerPort } from '../host';

function Catalog({ controller, model, clock }) {
  const query = useSyncExternalStore(controller.subscribe, controller.get);
  return <Projects model={model} query={query} policy={portfolioPolicy} clock={clock} onAction={controller.dispatch} labels={projectsLabels} renderLink={renderLink} collapsedTagCount={6} showSort={false} showClearAll={false} />;
}

function Workspace({ catalog, now }) {
  const history = useHistory();
  const [ready, setReady] = useState();
  useEffect(() => {
    const model = projectsModel(catalog);
    const controller = createProjectsLocationController({ model, policy: portfolioPolicy, port: routerPort(history), onError: (error) => { (window.__fixtureErrors ??= []).push(error.code); } });
    setReady({ controller, model, clock: { now, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone } });
    return controller.dispose;
  }, []);
  return ready ? <Catalog {...ready} /> : <p>Loading</p>;
}

export default () => <Page title="Projects">{(data) => <Workspace {...data} />}</Page>;
