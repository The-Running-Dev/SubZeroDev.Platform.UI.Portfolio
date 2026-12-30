import React from 'react';
import { CategoryGrid, Hero, RecentProjects, StatGrid, TechStack } from 'subzerodev-platform-ui-portfolio/blocks';
import { homeModel } from '../adapter.mjs';
import { Page, renderLink } from '../host';

const renderIcon = (icon) => icon;

function Home({ portfolio, catalog, now }) {
  const model = homeModel(portfolio, catalog, now);
  return (
    <>
      <Hero {...model.header} />
      <StatGrid items={model.statistics} />
      <CategoryGrid heading="Categories" categories={model.categories} renderIcon={renderIcon} renderLink={renderLink} />
      <RecentProjects heading="Recent Projects" headingLevel={3} projects={model.recentProjects} renderLink={renderLink} />
      <TechStack heading="Technologies & Skills" technologies={model.technologies} renderLink={renderLink} />
    </>
  );
}

export default () => <Page title="Home">{(data) => <Home {...data} />}</Page>;
