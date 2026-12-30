import React from 'react';
import { CV } from 'subzerodev-platform-ui-portfolio';
import { cvModel, headedAchievements } from '../adapter.mjs';
import { Page, renderLink } from '../host';

const slots = (cv, now) => headedAchievements(cv, now).map(({ id, parts }) => ({ id, content: parts.map(([heading, detail]) => <span key={heading}><strong>{heading}</strong>: {detail}</span>) }));

export default () => <Page title="CV">{({ cv, catalog, now }) => <CV model={cvModel(cv, catalog, now)} richTextSlots={slots(cv, now)} renderLink={renderLink} />}</Page>;
