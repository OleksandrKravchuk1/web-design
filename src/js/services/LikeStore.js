const STORAGE_KEY = "dt-liked";

const browserStorage = () => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
};

export class LikeStore {
  constructor(service, { storage = browserStorage(), key = STORAGE_KEY } = {}) {
    this.service = service;
    this.storage = storage;
    this.key = key;
    this.liked = new Set(this.read());
    this.pending = new Map();
    this.listeners = new Set();
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  state(id, likes) {
    return this.pending.get(id) ?? { likes, liked: this.liked.has(id), pending: false };
  }

  async toggle(id, likes) {
    if (this.pending.has(id)) {
      return;
    }
    const wasLiked = this.liked.has(id);
    const next = { likes: Math.max(0, likes + (wasLiked ? -1 : 1)), liked: !wasLiked, pending: true };
    this.pending.set(id, next);
    this.emit(id, next);

    try {
      const updated = await this.service.setLikes(id, next.likes);
      this.pending.delete(id);
      this.remember(id, next.liked);
      this.emit(id, { likes: updated.likes, liked: next.liked, pending: false });
    } catch (error) {
      this.pending.delete(id);
      this.emit(id, { likes, liked: wasLiked, pending: false }, error);
    }
  }

  emit(id, state, error = null) {
    this.listeners.forEach((listener) => listener(id, state, error));
  }

  remember(id, liked) {
    if (liked) {
      this.liked.add(id);
    } else {
      this.liked.delete(id);
    }
    try {
      this.storage?.setItem(this.key, JSON.stringify([...this.liked]));
    } catch {}
  }

  read() {
    try {
      const saved = JSON.parse(this.storage?.getItem(this.key) ?? "[]");
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  }
}
