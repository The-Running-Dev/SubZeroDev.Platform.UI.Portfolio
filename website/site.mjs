// One entry per site. Every statement comes from the named repository's source on 2026-12-30.
const gh = (r) => `https://github.com/The-Running-Dev/SubZeroDev.${r}`;

export const site = { name: "ui-portfolio", title: "UI Portfolio", projects: "Platform.UI.Portfolio", group: "Developer Tools",
  card: "Portfolio, CV and project pages for React and Vite sites.",
  headline: "Your Data and Branding, Ready-Made Pages",
  source: gh("Platform.UI.Portfolio"), licence: "MIT",
  intro: "Validated, server-render-safe Portfolio overview, CV and Projects pages for React and Vite sites, with a static build, preview and GitHub Pages delivery process. Your site keeps its data, copy, branding, routes and hosting.",
  picture: (h) => h.shot("portfolio-work.png", "A made-up designer's work page with search, filters and three project cards", "Projects page on a made-up client site") + h.shot("portfolio-profile.png", "A made-up designer's profile with roles, selected work and training", "One page laid out from JSON"),
  overview: (h) => h.part("What It Does", ["Checks your data before rendering it, and reports what failed.", "Offers whole pages or single blocks. The blocks are prerelease and may change.", "Ships one namespaced stylesheet with no global selectors."]) + h.p("Version 0.1.0-beta.1 is on npm."),
  docs: (h) => h.head("Install") + h.code("npm install --save-dev subzerodev-platform-ui-portfolio@0.1.0-beta.1") + h.head("Build a Site") + h.p("Every path argument is required.") + h.code("subzerodev-platform-ui-portfolio build --root . --config ./portfolio.config.js --out-dir ./dist") + h.p("The config module exports a PortfolioSiteConfigV1 built with definePortfolioSite.") + h.head("Stylesheet") + h.code('import "subzerodev-platform-ui-portfolio/styles.css";') + h.table([["--szd-portfolio-space", "Unit of space. Default 1rem"], ["--szd-portfolio-rail", "Width of the CV's side column. Default 13rem"], ["--szd-portfolio-rail-gap", "Space between side column and text. Default 2rem"], ["--szd-portfolio-measure", "Width of the CV's text. Default 50rem"], ["--szd-portfolio-rule", "Colour of the CV's lines"]]) };
