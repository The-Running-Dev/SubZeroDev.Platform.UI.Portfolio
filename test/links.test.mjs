import assert from "node:assert/strict";
import test from "node:test";
import { selectLinkDestination, validateCVViewModelV1 } from "../src/index.js";
import { ProjectCard, RoleEntry, SectionNav } from "../src/blocks.js";
import React from "react";
import { render } from "./composable.mjs";

const safe = ["#contact", "https://example.test/a?b=c#d", "http://example.test", "mailto:a@example.test", "tel:+359123", "/", "/work", "/work?tags=a%2Cb#top"];
const unsafe = ["//example.test", "/\\example.test", "/a\tb", "/a\nb", "\u0000/a", "https://example.test/\\a", "javascript:alert(1)", "data:text/html,x", "work", "./work", "../work", "?a=b", "", " /work", "ftp://example.test"];
const role = (technologyLinks) => ({ id: "r", title: "R", organization: "O", period: { display: "2020" }, achievements: [], technologies: ["C#", "Go"], technologyLinks });
const cv = (href) => ({ version: 1, header: { name: "N", contact: [{ label: "L", href }] }, sections: [] });

test("S23.6 one link rule decides in the validators, the selector and the blocks", () => {
  for (const href of safe) {
    assert.equal(validateCVViewModelV1(cv(href)).ok, true, href);
    assert.equal(selectLinkDestination({ label: "L", href }), href);
  }
  for (const href of unsafe) {
    assert.deepEqual(validateCVViewModelV1(cv(href)).issues?.map((item) => [item.code, item.path]), [["view.invalid_link", ["header", "contact", 0, "href"]]], JSON.stringify(href));
    assert.equal(selectLinkDestination({ label: "L", href }), undefined);
  }
});

test("S23.6 an unsafe destination passed straight to a block is text and never reaches a link renderer", () => {
  const asked = [];
  const renderLink = (props) => { asked.push(props.href); return React.createElement("b", null, props.children); };
  for (const href of unsafe) {
    for (const extra of [{}, { renderLink }]) {
      const markup = render(RoleEntry, { role: role([{ label: "C#", href }]), ...extra });
      assert.doesNotMatch(markup, /<a |<b>/);
      assert.match(markup, /C#/);
    }
  }
  assert.deepEqual(asked, []);
});

test("S23.5 a role tag with a link is an anchor with that exact href through both renderers, and one without is text", () => {
  const props = { role: role([{ label: "C#", href: "/work?tags=c%23" }]) };
  assert.match(render(RoleEntry, props), /<a class="szd-portfolio-link" href="\/work\?tags=c%23">C#<\/a>/);
  assert.match(render(RoleEntry, props), /<li class="szd-portfolio-label">Go<\/li>/);
  const seen = [];
  const markup = render(RoleEntry, { ...props, renderLink: (link) => { seen.push(link); return React.createElement("a", { href: link.href, "data-router": "" }, link.children); } });
  assert.match(markup, /<a href="\/work\?tags=c%23" data-router="">C#<\/a>/);
  assert.deepEqual(seen.map(({ children, ...rest }) => rest), [{ href: "/work?tags=c%23", newContext: false, className: "szd-portfolio-link", accessibleLabel: undefined }]);
});

test("a new context is safe in the package's anchor and reported to the host's renderer", () => {
  const project = { id: "p", title: "P", summary: "S", categoryIds: [], tags: [], technologies: [], links: [{ label: "Open", href: "https://example.test/", target: "new-context", accessibleLabel: "Open P" }] };
  assert.match(render(ProjectCard, { project }), /aria-label="Open P" target="_blank" rel="noopener noreferrer"/);
  let link;
  render(ProjectCard, { project, renderLink: (given) => { link = given; return React.createElement("i"); } });
  assert.equal(link.newContext, true);
  assert.match(render(SectionNav, { label: "On this page", items: [{ targetId: "work", label: "Work" }] }), /href="#work"/);
});
