import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import 'subzerodev-platform-ui-portfolio/styles.css';
import { About } from './about.jsx';
import { homeContent } from './content.mjs';
import { Header } from './header.jsx';
import { Home } from './home.jsx';
import './home.css';
import { Notebook } from './notebook.jsx';
import { Profile, ProfileFromSource, ProfileInCode } from './profile.jsx';
import { readSettings } from './source.mjs';
import { route, workPath } from './routes.mjs';
import { Work } from './work.jsx';

const pages = {
  '/': ({ settings }) => <Home content={homeContent(settings)} />,
  '/about': ({ settings }) => <About roles={homeContent(settings).roles.slice(0, 1)} />,
  '/notebook': ({ settings }) => <Notebook content={homeContent(settings)} />,
  [workPath]: Work, '/profile': Profile, '/profile-source': ProfileFromSource, '/profile-in-code': ProfileInCode,
};

function Site() {
  const [settings, setSettings] = useState();
  useEffect(() => { readSettings().then(setSettings); }, []);
  const Page = pages[route()];
  return <><Header /><main>{!Page ? <h1>Not found</h1> : settings ? <Page settings={settings} /> : <p>Loading</p>}</main></>;
}

createRoot(document.getElementById('app')).render(<Site />);
