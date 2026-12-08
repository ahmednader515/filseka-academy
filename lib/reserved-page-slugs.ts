/** CMS pages must never prerender or shadow an independently implemented route. */
export const RESERVED_PAGE_SLUGS = new Set([
  "home", "about", "contact", "support", "courses", "teachers", "portfolio",
  "blog", "store", "dashboard", "login", "register", "verify-email", "add-balance",
  "api", "download",
]);
