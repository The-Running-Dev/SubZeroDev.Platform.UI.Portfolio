import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useHistory } from '@docusaurus/router';
import { Projects } from 'subzerodev-platform-ui-portfolio';
import { ProjectHeader } from 'subzerodev-platform-ui-portfolio/blocks';
import { createProjectsLocationController } from 'subzerodev-platform-ui-portfolio/browser';
import { portfolioPolicy, projectsLabels, projectsModel, projectsSubtitle } from '../adapter.mjs';
import { Page, renderLink, routerPort } from '../host';

/** Where the page scrolls after a filter changes, and back. The live site does the same. */
function useResultsNavigation(page) {
  return useMemo(() => {
    const find = (name) => page.current.querySelector(name);
    return {
      backToFiltersLabel: '↑ Back to Filters',
      onShowResults: () => window.scrollTo({ top: Array.from(page.current.querySelectorAll('.szd-portfolio-filter')).at(-1).getBoundingClientRect().top + window.scrollY - 20, behavior: 'smooth' }),
      onBackToFilters: () => find('.szd-portfolio-search').scrollIntoView({ behavior: 'smooth', block: 'start' }),
    };
  }, [page]);
}

function Catalog({ controller, model, clock, subtitle }) {
  const page = useRef(null);
  const resultsNavigation = useResultsNavigation(page);
  // The live page starts in its search box.
  useEffect(() => page.current.querySelector('.szd-portfolio-search input').focus(), []);
  const query = useSyncExternalStore(controller.subscribe, controller.get);
  return (
    <div ref={page}>
      <ProjectHeader title="Projects" subtitle={subtitle} />
      <Projects model={model} query={query} policy={portfolioPolicy} clock={clock} onAction={controller.dispatch} labels={projectsLabels} renderLink={renderLink} collapsedTagCount={3} showSort={false} showClearAll={false} resultsNavigation={resultsNavigation} />
    </div>
  );
}

function Workspace({ catalog, now }) {
  const history = useHistory();
  const [ready, setReady] = useState();
  useEffect(() => {
    const model = projectsModel(catalog);
    const controller = createProjectsLocationController({ model, policy: portfolioPolicy, port: routerPort(history), onError: (error) => { (window.__fixtureErrors ??= []).push(error.code); } });
    setReady({ controller, model, subtitle: projectsSubtitle(catalog), clock: { now, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone } });
    return controller.dispose;
  }, []);
  return ready ? <Catalog {...ready} /> : <p>Loading</p>;
}

export default () => <Page title="Projects">{(data) => <Workspace {...data} />}</Page>;
