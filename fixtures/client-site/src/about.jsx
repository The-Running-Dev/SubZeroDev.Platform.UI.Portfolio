// A short CV made from single blocks. Only what is listed here exists: contributions come first, then the chosen roles.
import { ContributionList, CVHeader, RoleTimeline, SectionNav } from 'subzerodev-platform-ui-portfolio/blocks';

const header = {
  name: 'Mira Vale',
  headline: 'Lettering and identity',
  focus: ['Identity', 'Lettering', 'Wayfinding'],
  contact: [{ label: 'studio@example.test', href: 'mailto:studio@example.test' }, { label: 'By appointment, Harbor Street' }],
};
const given = [
  { id: 'signs', title: 'Harbor sign library', link: { label: 'Harbor sign library', href: 'https://example.test/signs' }, description: { kind: 'text', value: 'Free signs for small public buildings.' }, impact: 'Used by nine libraries', technologies: ['wayfinding'] },
  { id: 'letters', title: 'Open letters workshop', description: { kind: 'text', value: 'A yearly class for school leavers.' }, technologies: [] },
];

export function About({ roles }) {
  return (
    <>
      <CVHeader header={header} />
      <SectionNav label="About Mira" items={[{ targetId: 'given', label: 'Given away' }, { targetId: 'selected-roles', label: 'Selected roles' }]} />
      <ContributionList id="given" heading="Given away" items={given} />
      <RoleTimeline id="selected-roles" heading="Selected roles" roles={roles} />
    </>
  );
}
