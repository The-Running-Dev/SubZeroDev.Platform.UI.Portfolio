// Reads a rendered page into OutlineNodeV1 trees and compares two trees.

/**
 * Runs in the page. `spec` says which elements are sections, entries and named parts;
 * headings, links, images and lists are recognised by their element. Everything else is text.
 */
export function readOutline({ root, sections, entries, parts }) {
  const clean = (value) => value.replace(/\s+/g, ' ').trim();
  const slug = (value) => value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const find = (element, rules) => rules.find((rule) => element.matches(rule.selector));
  const hidden = (element) => element.getAttribute('aria-hidden') === 'true' || element.hidden || getComputedStyle(element).display === 'none' || getComputedStyle(element).visibility === 'hidden';
  const visibleText = (node) => node.nodeType === Node.TEXT_NODE ? node.data : node.nodeType === Node.ELEMENT_NODE && !hidden(node) ? node.tagName === 'IMG' ? node.alt : [...node.childNodes].map(visibleText).join('') : '';
  const name = (element) => clean(element.getAttribute('aria-label') ?? '') || clean(visibleText(element)) || clean(element.getAttribute('title') ?? '');
  const structural = 'h1,h2,h3,h4,h5,h6,a,img,ul,ol,dl,button,section';
  const rules = [...sections, ...entries, ...parts].map((rule) => rule.selector).join(',');
  const holdsStructure = (element) => element.matches(structural) || element.matches(rules) || element.querySelector(`${structural},${rules}`) !== null;

  const walk = (parent, part, silent) => {
    const nodes = [];
    let run = '';
    const flush = () => { const text = clean(run); if (text && !silent) nodes.push({ kind: 'text', ...(part ? { part } : {}), text }); run = ''; };
    for (const child of parent.childNodes) {
      if (child.nodeType === Node.TEXT_NODE) { run += child.data; continue; }
      if (child.nodeType !== Node.ELEMENT_NODE || ['SCRIPT', 'STYLE'].includes(child.tagName)) continue;
      const quiet = silent || hidden(child);
      // Inline text without structure of its own belongs to the text around it.
      if (!holdsStructure(child) && (quiet || /^(inline|contents)/.test(getComputedStyle(child).display))) { if (!quiet) run += visibleText(child); continue; }
      flush();
      nodes.push(...node(child, find(child, parts)?.part ?? part, quiet));
    }
    flush();
    return nodes;
  };
  const node = (element, part, silent) => {
    const named = part ? { part } : {};
    const section = find(element, sections);
    if (section) return [{ kind: section.kind ?? 'section', id: element.id || section.id, children: walk(element, undefined, silent) }];
    const entry = find(element, entries);
    if (entry) {
      const children = element.tagName === 'A' ? link(element, undefined, silent) : walk(element, undefined, silent);
      const first = (list) => list.reduce((found, item) => found ?? (item.kind === 'heading' ? item.text ?? item.children[0].text : item.children ? first(item.children) : undefined), undefined);
      const text = (list) => list.reduce((found, item) => found ?? item.text ?? (item.children ? text(item.children) : undefined), undefined);
      return [{ kind: 'entry', id: entry.idAttribute ? element.getAttribute(entry.idAttribute) : slug((entry.idText ? clean(visibleText(element.querySelector(entry.idText))) : first(children) ?? text(children)) ?? ''), part: entry.kind, children }];
    }
    // A hidden list that has words is closed. One without any is an empty list that something left behind.
    if (silent && /^(UL|OL|DL)$/.test(element.tagName) && clean(element.textContent)) return [];
    if (/^(UL|OL|DL)$/.test(element.tagName)) return [{ kind: 'list', ...named, children: walk(element, part, silent) }];
    if (silent) return walk(element, part, true);
    if (/^H[1-6]$/.test(element.tagName)) {
      const inner = element.querySelector('a');
      return [{ kind: 'heading', part: part ?? 'heading', level: Number(element.tagName[1]), ...(inner ? { children: link(inner, undefined, silent) } : { text: name(element) }) }];
    }
    if (element.tagName === 'A') return link(element, part, silent);
    if (element.tagName === 'BUTTON') return [{ kind: 'other', ...named, text: name(element) }];
    if (element.tagName === 'IMG') return [{ kind: 'image', ...named, text: element.alt }];
    return walk(element, part, silent);
  };
  // A link around a card keeps the card's content; any other link is its accessible name.
  const link = (element, part, silent) => {
    const block = element.querySelector(`h1,h2,h3,h4,h5,h6,${rules}`) !== null;
    return [{ kind: 'link', ...(part ? { part } : {}), href: element.getAttribute('href'), ...(block ? { children: walk(element, undefined, silent) } : { text: name(element) }) }];
  };
  const page = document.querySelector(root);
  if (!page) throw new Error(`No page root ${root}`);
  const top = [];
  // Every element directly inside the page root is a node; a main landmark is transparent.
  const direct = (parent) => { for (const child of parent.children) { if (child.tagName === 'MAIN') direct(child); else if (find(child, sections)) top.push(...node(child)); else { const children = walk(child, undefined, hidden(child)); top.push({ kind: 'other', ...(child.id ? { id: child.id } : {}), children }); } } };
  direct(page);
  const ids = new Map();
  const unique = (list) => { for (const item of list) { if (item.kind === 'entry') { const count = (ids.get(item.id) ?? 0) + 1; ids.set(item.id, count); if (count > 1) item.id = `${item.id}-${count}`; } if (item.children) { if (item.kind === 'section') ids.clear(); unique(item.children); } } };
  unique(top);
  return top;
}

export const referenceHome = {
  root: '.theme-layout-main',
  sections: [
    { selector: 'header.heroBanner', id: 'hero', kind: 'other' },
    { selector: 'section.stats', id: 'statistics' },
    { selector: 'section.projectShowcase', id: 'categories' },
    { selector: 'section.projectShowcase + section', id: 'recent-projects' },
    { selector: 'section.techStack', id: 'technologies' },
  ],
  entries: [
    { selector: '.statItem', kind: 'statistic', idText: '.statLabel' },
    { selector: 'section.projectShowcase .projectCard', kind: 'category' },
    { selector: 'div.projectCard', kind: 'project-card' },
    { selector: '.techGrid > *', kind: 'technology', idText: '.techName' },
  ],
  parts: [
    { selector: '.heroSubtitle', part: 'summary' },
    { selector: '.statNumber', part: 'value' }, { selector: '.statLabel', part: 'label' },
    { selector: '.projectIcon', part: 'icon' }, { selector: '.projectTitle, .hero__title', part: 'title' },
    { selector: '.projectShowcase .projectDescription', part: 'description' }, { selector: '.projectDescription', part: 'summary' },
    { selector: '.projectLinkIcon', part: 'link' }, { selector: '.portfolioProjectTags', part: 'tags' },
    { selector: '.techIndicator', part: 'indicator' }, { selector: '.techName', part: 'label' }, { selector: '.techCategory', part: 'category' },
  ],
};

export const referenceCv = {
  root: '.cv-wrap',
  sections: [{ selector: 'header.cv-header', id: 'top', kind: 'other' }, { selector: 'section.cv-section[id]' }, { selector: 'section.cv-section:not([id])', id: 'quote' }, { selector: '.cvr-top', id: 'back-to-top', kind: 'other' }],
  entries: [
    { selector: '.timeline-item', kind: 'role' },
    { selector: '#projects > .cvr-row', kind: 'cv-project' },
    { selector: '#opensource > .cvr-row', kind: 'contribution' },
    { selector: '#timeline-projects > .cvr-row', kind: 'career-period' },
    { selector: '#education > .cvr-row', kind: 'education' },
  ],
  parts: [
    { selector: '.cv-header h1', part: 'headline' }, { selector: '.cvr-focus', part: 'focus' }, { selector: '.cvr-contact', part: 'contact' }, { selector: '.cvr-nav', part: 'navigation' },
    { selector: '#about .cvr-body', part: 'body' }, { selector: '.cv-badges', part: 'badges' }, { selector: '#tech .cvr-inline', part: 'chips' }, { selector: '.cv-quote', part: 'body' },
    { selector: '#projects .cvr-date', part: 'year' }, { selector: '.cvr-date', part: 'period' }, { selector: '.cvr-location', part: 'location' },
    { selector: '#timeline-projects .cvr-title', part: 'label' }, { selector: '.cvr-title', part: 'title' },
    { selector: '.cvr-site', part: 'website' }, { selector: '.cvr-company', part: 'organization' }, { selector: '.cvr-summary', part: 'summary' },
    { selector: '.timeline-achievements', part: 'achievements' }, { selector: '.cv-tech-tags, .timeline-tech-tags, .cv-tech-tag', part: 'technologies' },
    { selector: '#timeline-projects .cvr-bullets', part: 'projects' }, { selector: '#timeline-projects .cvr-body > p', part: 'focus' },
    { selector: '#opensource .cvr-muted', part: 'impact' }, { selector: '#opensource .cvr-body > p', part: 'description' }, { selector: '#projects .cvr-body > p', part: 'summary' },
    { selector: '#education .cvr-muted', part: 'details' }, { selector: '#education .cvr-body > p', part: 'institution' },
  ],
};
