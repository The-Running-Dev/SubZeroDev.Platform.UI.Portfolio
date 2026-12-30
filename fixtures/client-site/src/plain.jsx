// Home before this site's own theme: the same component with the package's stylesheet and nothing else.
import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import 'subzerodev-platform-ui-portfolio/styles.css';
import { homeContent } from './content.mjs';
import { Home } from './home.jsx';
import { readSettings } from './source.mjs';

function Plain() {
  const [settings, setSettings] = useState();
  useEffect(() => { readSettings().then(setSettings); }, []);
  return <main>{settings ? <Home content={homeContent(settings)} /> : <p>Loading</p>}</main>;
}

createRoot(document.getElementById('app')).render(<Plain />);
