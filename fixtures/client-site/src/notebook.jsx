// Single CV blocks on an ordinary page, without a CV model.
import { AchievementList, CVSummary, EducationList } from 'subzerodev-platform-ui-portfolio/blocks';

export const Notebook = ({ content }) => (
  <>
    <h1>Studio notebook</h1>
    <CVSummary heading="In short" body={{ kind: 'text', value: 'Letters first, then everything around them.' }} />
    <AchievementList heading="Proud of" items={[{ kind: 'text', value: 'Drew the street names of a whole town.' }]} />
    <EducationList heading="Training" items={content.education} titleField="qualification" />
  </>
);
