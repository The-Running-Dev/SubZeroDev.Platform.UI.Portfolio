// The link rule: one decision about which destinations may become clickable (P37).

const protocols = new Set(["http:", "https:", "mailto:", "tel:"]);
const testOrigin = "https://szd-portfolio.invalid";
const unsafeCharacters = /[\u0000-\u001f\u007f\\]/;

function parse(href, base) {
  try { return new URL(href, base); } catch { return undefined; }
}

export function isRootRelativePath(href) {
  return typeof href === "string" && !unsafeCharacters.test(href) && href.startsWith("/") && !href.startsWith("//")
    && parse(href, testOrigin)?.origin === testOrigin;
}

export function isSafeHref(href) {
  if (typeof href !== "string" || href.trim() === "" || unsafeCharacters.test(href)) return false;
  if (href.startsWith("#")) return true;
  if (href.startsWith("/")) return isRootRelativePath(href);
  return protocols.has(parse(href)?.protocol);
}

export function isSafeImageUrl(url) {
  return typeof url === "string" && !unsafeCharacters.test(url)
    && (isRootRelativePath(url) || ["http:", "https:"].includes(parse(url)?.protocol));
}

export function selectLinkDestination(link) {
  return isSafeHref(link.href) ? link.href : undefined;
}
