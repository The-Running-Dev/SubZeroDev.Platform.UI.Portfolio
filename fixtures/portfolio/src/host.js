// What the Portfolio site supplies: its data, its link component and its router.
import React, { useEffect, useState } from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';

const folder = 'https://the-running-dev.github.io/Data/portfolio/';
const inputs = ['projects.json', 'portfolioData.json', 'cvData.json'];

async function load(name) {
  const response = await fetch(folder + name, { cache: 'no-store' });
  if (!response.ok) throw new Error(`${name}: ${response.status}`);
  return response.json();
}

/** The site's data layer reads all three files on every page, as the live site does. */
export function Page({ title, children }) {
  const [state, setState] = useState({});
  useEffect(() => { Promise.all(inputs.map(load)).then(([catalog, portfolio, cv]) => setState({ data: { catalog, portfolio, cv, now: new Date().toISOString() } }), (error) => setState({ error })); }, []);
  return (
    <Layout title={title}>
      <div className="fixture-content">{state.error ? <p role="alert">{state.error.message}</p> : state.data ? children(state.data) : <p>Loading</p>}</div>
    </Layout>
  );
}

/** Pages of this site go through the router. Fragments and other sites are plain anchors. */
export function renderLink({ href, newContext, className, accessibleLabel, children }) {
  if (href.startsWith('/')) return <Link to={href} className={className} aria-label={accessibleLabel} data-fixture-link="router">{children}</Link>;
  return <a href={href} className={className} aria-label={accessibleLabel} {...(newContext ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{children}</a>;
}

/** The router's history as the package's location port. It reports every change except the port's own writes. */
export function routerPort(history) {
  let writing = false;
  return {
    read: () => window.location.pathname + window.location.search + window.location.hash,
    write: ({ url, method }) => {
      writing = true;
      try { history[method](url); } finally { writing = false; }
      (window.__portWrites ??= []).push({ url, method });
    },
    subscribe: (listener) => history.listen(() => { if (!writing) listener(); }),
  };
}
