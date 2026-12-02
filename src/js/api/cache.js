const DEFAULT_TTL = 60_000;

export class RequestCache {
  constructor({ ttl = DEFAULT_TTL, storage = null, prefix = "dt-cache:" } = {}) {
    this.ttl = ttl;
    this.storage = storage;
    this.prefix = prefix;
    this.map = new Map();
    this.version = 0;
  }

  static key(url, params = {}) {
    const sorted = Object.entries(params).sort(([a], [b]) => a.localeCompare(b));
    return `${url}?${new URLSearchParams(sorted)}`;
  }

  get(key) {
    const entry = this.map.get(key) ?? this.read(key);
    if (!entry) {
      return null;
    }
    if (Date.now() - entry.time >= this.ttl) {
      this.delete(key);
      return null;
    }
    this.map.set(key, entry);
    return entry.value;
  }

  set(key, value, version = this.version) {
    if (version !== this.version) {
      return;
    }
    const entry = { value, time: Date.now() };
    this.map.set(key, entry);
    try {
      this.storage?.setItem(this.prefix + key, JSON.stringify(entry));
    } catch {}
  }

  delete(key) {
    this.map.delete(key);
    try {
      this.storage?.removeItem(this.prefix + key);
    } catch {}
  }

  invalidate(resource) {
    this.version++;
    this.keys()
      .filter((key) => key.startsWith(`${resource}?`) || key.startsWith(`${resource}/`))
      .forEach((key) => this.delete(key));
  }

  read(key) {
    try {
      return JSON.parse(this.storage?.getItem(this.prefix + key) ?? "null");
    } catch {
      return null;
    }
  }

  keys() {
    const keys = new Set(this.map.keys());
    try {
      for (let index = 0; index < (this.storage?.length ?? 0); index++) {
        const name = this.storage.key(index);
        if (name.startsWith(this.prefix)) {
          keys.add(name.slice(this.prefix.length));
        }
      }
    } catch {}
    return [...keys];
  }
}

const browserStorage = () => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
};

export const requestCache = new RequestCache({ storage: browserStorage() });
