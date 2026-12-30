// The smallest Docusaurus site that can host the three Portfolio pages.
module.exports = {
  title: 'Portfolio fixture',
  url: 'https://fixture.invalid',
  baseUrl: '/',
  presets: [['classic', { docs: false, blog: false, sitemap: false, theme: { customCss: require.resolve('subzerodev-platform-ui-portfolio/styles.css') } }]],
  themeConfig: { navbar: { title: 'Portfolio fixture', items: [] } },
};
