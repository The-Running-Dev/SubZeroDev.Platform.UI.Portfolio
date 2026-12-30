import { Component, useEffect, useState } from 'react';
import { ComposedPage, composedPageViewModelV1Contract, defineSource, resolveSource } from 'subzerodev-platform-ui-portfolio';
import { EducationEntry, Hero, ProjectCard, RoleEntry } from 'subzerodev-platform-ui-portfolio/blocks';
import { pageModel } from './mapping.mjs';
import { bundledRecords, bundledText, fetchRecords, loadPage, validPage } from './source.mjs';
import { workLink } from './routes.mjs';

const slots = [{ id: 'lead-bio', content: <p>Leads the identity team and still draws letters.</p> }];
const publish = (outcome) => { window.__profile = { state: outcome.state, code: outcome.error?.code, issues: outcome.error?.issues ?? [], causeRetained: outcome.error?.cause !== undefined, bundledText: outcome.bundledText }; };

/** A page that can't render is this site's error state. The failed page leaves nothing behind. */
class Boundary extends Component {
  state = {};
  static getDerivedStateFromError(error) { return { error }; }
  render() { return this.state.error ? <Failure outcome={{ state: 'error', error: this.state.error }} /> : this.props.children; }
}

function Failure({ outcome }) {
  useEffect(() => publish(outcome));
  return <p role="alert">This page is not available right now.</p>;
}

function useOutcome(settings, load) {
  const [outcome, setOutcome] = useState();
  useEffect(() => { load(settings).then(setOutcome, (error) => setOutcome({ state: 'error', error })); }, []);
  return outcome && { ...outcome, bundledText: settings.source === 'bundled' ? bundledText(settings.bundled) : undefined };
}

function Shown({ outcome, children }) {
  useEffect(() => publish(outcome));
  return <>{outcome.state === 'fallback' && <p role="status" className="client-notice">We are showing a saved copy of this page.</p>}{children}</>;
}

function Page({ settings, load }) {
  const outcome = useOutcome(settings, load);
  if (!outcome) return <p>Loading</p>;
  if (outcome.state === 'error') return <Failure outcome={outcome} />;
  const { model } = outcome;
  return (
    <Boundary>
      <Shown outcome={outcome}>
        {model.layout.sections[0].kind !== 'hero' && <h1>Profile</h1>}
        {settings.prefix && <p><a href={`#${settings.prefix}training`}>Skip to training</a></p>}
        <ComposedPage model={model} richTextSlots={slots} sectionIdPrefix={settings.prefix} />
      </Shown>
    </Boundary>
  );
}

export const Profile = ({ settings }) => <Page settings={settings} load={loadPage} />;

// M10: the package's source functions do the validating, projecting and falling back.
const accept = (value) => ({ ok: true, value });
async function resolvePage(settings) {
  const source = defineSource({
    id: 'profile', timing: 'browser',
    provider: { kind: 'client-http', publicDescriptor: [], resolve: async () => ({ value: await fetchRecords(), metadata: [] }) },
    validateRaw: accept,
    project: (records) => pageModel(records, workLink),
    viewModel: composedPageViewModelV1Contract,
    fallback: pageModel(bundledRecords(settings.fallback), workLink),
  });
  const result = await resolveSource(source, { cancelled: false, onCancel: () => () => {} });
  return { state: result.status === 'ready' ? 'page' : 'fallback', model: result.data, error: result.error };
}
export const ProfileFromSource = ({ settings }) => <Page settings={settings} load={resolvePage} />;

// M7: the same page, arranged here instead of in JSON. Each entry stands alone in this site's own section.
export function ProfileInCode({ settings }) {
  const { content } = validPage(bundledRecords(settings.bundled));
  const find = (list, id) => list.find((item) => item.id === id);
  useEffect(() => publish({ state: 'page', bundledText: bundledText(settings.bundled) }));
  return (
    <div className="client-page">
      <section id="intro"><Hero title={content.hero.title} summary={content.hero.summary} /></section>
      <section id="now"><h2>Now</h2><RoleEntry role={find(content.roles, 'lead')} /></section>
      <section id="selected"><h2>Selected work</h2><ProjectCard project={find(content.projects, 'exhibit')} /><ProjectCard project={find(content.projects, 'atlas')} /></section>
      <section id="training"><h2>Training</h2><EducationEntry item={find(content.education, 'mdes')} /></section>
      <section id="earlier"><h2>Earlier</h2><RoleEntry role={find(content.roles, 'independent')} /></section>
      <section id="also"><h2>Also</h2><ProjectCard project={find(content.projects, 'journal')} /></section>
    </div>
  );
}
