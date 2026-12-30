// Home, arranged here from single blocks: who this is, two chosen case studies and a short timeline.
import { Hero, ProjectCard, RoleTimeline, SectionNav } from 'subzerodev-platform-ui-portfolio/blocks';

const chosen = ['exhibit', 'atlas'];

export function Home({ content }) {
  const studies = chosen.map((id) => content.projects.find((project) => project.id === id));
  return (
    <div className="home">
      <Hero title={content.hero.title} summary={content.hero.summary} />
      <SectionNav label="On this page" items={[{ targetId: 'case-studies', label: 'Case studies' }, { targetId: 'places', label: 'Places' }, { targetId: 'contact', label: 'Contact' }]} />
      <section id="case-studies">
        <h2>Case studies</h2>
        <div className="szd-portfolio-project-grid">{studies.map((project) => <ProjectCard key={project.id} project={project} />)}</div>
      </section>
      <RoleTimeline id="places" heading="Where I have worked" roles={content.roles} />
      <section id="contact"><h2>Contact</h2><p>Write to the studio.</p></section>
    </div>
  );
}
