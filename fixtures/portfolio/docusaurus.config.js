// The smallest Docusaurus site that can host the three Portfolio pages under Portfolio's own header.
module.exports = {
  title: 'Portfolio fixture',
  url: 'https://fixture.invalid',
  baseUrl: '/',
  // The saved text size and reader mode apply before the first paint. The controls take over once the scripts load.
  headTags: [{ tagName: 'script', attributes: {}, innerHTML: "try{var d=document.documentElement,s=localStorage.getItem('portfolio-text-size');if(s==='small'||s==='large')d.setAttribute('data-szd-portfolio-text-size',s);if(localStorage.getItem('portfolio-reader-mode')==='true')d.setAttribute('data-szd-portfolio-reader-mode','true')}catch(e){}" }],
  presets: [['classic', { docs: false, blog: false, sitemap: false, theme: { customCss: [require.resolve('subzerodev-platform-ui-portfolio/styles.css'), './src/css/site.css', './src/css/cv.css', './src/css/projects.css', './src/css/home.css'] } }]],
  themeConfig: {
    colorMode: { defaultMode: 'dark', disableSwitch: false, respectPrefersColorScheme: false },
    navbar: { hideOnScroll: false, items: [
      { to: '/', position: 'left', label: 'Portfolio', activeBaseRegex: '^/(portfolio)?$' },
      { to: '/projects', position: 'left', label: 'Projects' },
      { to: '/cv', position: 'left', label: 'CV/Resume' },
    ] },
  },
};
