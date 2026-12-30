import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { RoleTimeline, SectionNav } from 'subzerodev-platform-ui-portfolio/blocks';
import 'subzerodev-platform-ui-portfolio/styles.css';
import { Header } from './header.jsx';
import { pageModel } from './mapping.mjs';
import { Profile, ProfileFromSource, ProfileInCode } from './profile.jsx';
import { bundledRecords, readSettings } from './source.mjs';
import { route, workLink, workPath } from './routes.mjs';
import { Work } from './work.jsx';

const content = (settings) => pageModel(bundledRecords(settings.bundled), workLink).content;

function Home({ settings }) {
  const { roles, projects } = content(settings);
  const [exhibit] = projects;
  return (
    <>
      <h1>Studio notebook</h1>
      <SectionNav label="On this page" items={[{ targetId: 'contact', label: 'Contact' }]} />
      <RoleTimeline heading="Where I have worked" roles={roles} />
      <RoleTimeline heading="Elsewhere" roles={[{ ...roles[1], id: 'elsewhere', website: exhibit.links[0] }]} />
      <section id="contact" style={{ marginTop: '120vh' }}><h2>Contact</h2><p>Write to the studio.</p></section>
    </>
  );
}

function About({ settings }) {
  return <><h1>About</h1><RoleTimeline heading="Now" roles={content(settings).roles.slice(0, 1)} /></>;
}

const pages = { '/': Home, '/about': About, [workPath]: Work, '/profile': Profile, '/profile-source': ProfileFromSource, '/profile-in-code': ProfileInCode };

function Site() {
  const [settings, setSettings] = useState();
  useEffect(() => { readSettings().then(setSettings); }, []);
  const Page = pages[route()];
  return <><Header /><main>{!Page ? <h1>Not found</h1> : settings ? <Page settings={settings} /> : <p>Loading</p>}</main></>;
}

createRoot(document.getElementById('app')).render(<Site />);
