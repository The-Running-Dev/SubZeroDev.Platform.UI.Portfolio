// This site's own addresses. The package never sees a base path; it receives finished links.
export const base = import.meta.env.BASE_URL;
export const url = (path) => `${base.replace(/\/$/, '')}${path}`;
export const workPath = __WORK_PATH__;
export const workLink = (tag) => `${url(workPath)}?tags=${encodeURIComponent(tag)}`;
export const route = () => location.pathname.slice(base.length - 1).replace(/(.)\/$/, '$1');
