import React from 'react';
import { CV } from 'subzerodev-platform-ui-portfolio';
import { cvModel } from '../adapter.mjs';
import { Page, renderLink } from '../host';

export default () => <Page title="CV">{({ cv, catalog, now }) => <CV model={cvModel(cv, catalog, now)} renderLink={renderLink} />}</Page>;
