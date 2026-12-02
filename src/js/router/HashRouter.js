const DEFAULT_PATH = "/list";

export class HashRouter {
  constructor(routes, { notFound } = {}) {
    this.routes = routes.map(({ path, handler }) => ({
      handler,
      pattern: new RegExp(`^${path.replace(/:\w+/g, "([^/]+)")}$`),
    }));
    this.notFound = notFound;
    this.current = null;
  }

  static parse(hash) {
    if (hash === "" || hash === "#" || hash === "#/") {
      return DEFAULT_PATH;
    }
    return hash.startsWith("#/") ? hash.slice(1) : null;
  }

  start() {
    window.addEventListener("hashchange", () => this.resolve());
    this.resolve();
  }

  resolve() {
    const initial = this.current === null;
    const path = HashRouter.parse(window.location.hash) ?? this.current ?? DEFAULT_PATH;
    if (path === this.current) {
      return;
    }
    this.current = path;

    for (const route of this.routes) {
      const match = path.match(route.pattern);
      if (match) {
        route.handler({ params: match.slice(1), initial });
        return;
      }
    }
    this.notFound?.({ params: [], initial });
  }
}
