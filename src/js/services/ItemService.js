import { http, HttpError } from "../api/http.js";
import { endpoints } from "../api/endpoints.js";
import { RequestCache, requestCache } from "../api/cache.js";

export const SORTS = {
  popular: { field: "stars", order: "desc" },
  liked: { field: "likes", order: "desc" },
  recent: { field: "datePublished", order: "desc" },
  name: { field: "name", order: "asc" },
};

export const DEFAULT_SORT = "popular";

export class ItemService {
  constructor(client = http, { resource = endpoints.tools, categoriesResource = endpoints.categories, cache = requestCache } = {}) {
    this.client = client;
    this.cache = cache;
    this.resource = resource;
    this.categoriesResource = categoriesResource;
    this.categoriesRequest = null;
  }

  async fetch(url, params = {}, { signal } = {}) {
    const key = RequestCache.key(url, params);
    const cached = this.cache.get(key);
    if (cached) {
      return cached;
    }
    const { version } = this.cache;
    const response = await this.client.get(url, { params, signal });
    const value = { data: response.data, total: Number(response.headers["x-total-count"] ?? 0) };
    this.cache.set(key, value, version);
    return value;
  }

  getCategories() {
    this.categoriesRequest ??= this.fetch(this.categoriesResource)
      .then(({ data }) => data)
      .finally(() => (this.categoriesRequest = null));
    return this.categoriesRequest;
  }

  async getList({ q = "", category = "", local = false, sort = DEFAULT_SORT, order = "", page = 1, limit = 9 } = {}, { signal } = {}) {
    const categoriesRequest = this.getCategories();
    const categories = category ? await categoriesRequest : null;
    const { field, order: defaultOrder } = SORTS[sort] ?? SORTS[DEFAULT_SORT];

    const params = { _page: page, _limit: limit, _sort: field, _order: order || defaultOrder };
    if (q) {
      params.q = q;
    }
    if (category) {
      const match = categories.find((item) => item.slug === category);
      params.categoryId = match ? match.id : 0;
    }
    if (local) {
      params.local = true;
    }

    const [{ data, total }, allCategories] = await Promise.all([
      this.fetch(this.resource, params, { signal }),
      categoriesRequest,
    ]);

    return {
      items: data.map((tool) => this.withCategory(tool, allCategories)),
      total,
      page,
      limit,
      pages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  async getCategoryCounts() {
    const categories = await this.getCategories();
    const count = async (params) => (await this.fetch(this.resource, { ...params, _page: 1, _limit: 1 })).total;
    const [all, ...perCategory] = await Promise.all([
      count({}),
      ...categories.map((category) => count({ categoryId: category.id })),
    ]);
    return {
      all,
      bySlug: Object.fromEntries(categories.map((category, index) => [category.slug, perCategory[index]])),
    };
  }

  async getById(id, { signal } = {}) {
    const [{ data: tool }, { data: snippets }, categories] = await Promise.all([
      this.fetch(`${this.resource}/${id}`, {}, { signal }),
      this.fetch(`${this.resource}/${id}/snippets`, {}, { signal }),
      this.getCategories(),
    ]);
    return { ...this.withCategory(tool, categories), snippets };
  }

  async getBySlug(slug, { signal } = {}) {
    const { data } = await this.fetch(this.resource, { slug }, { signal });
    if (!data.length) {
      throw new HttpError("Not found", { kind: "http", status: 404 });
    }
    return this.getById(data[0].id, { signal });
  }

  async setLikes(id, likes) {
    try {
      const { data } = await this.client.patch(`${this.resource}/${id}`, { likes });
      return data;
    } finally {
      this.cache.invalidate(this.resource);
    }
  }

  withCategory(tool, categories) {
    return { ...tool, category: categories.find((item) => item.id === tool.categoryId) ?? null };
  }
}
