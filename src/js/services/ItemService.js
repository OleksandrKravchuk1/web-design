import { http, HttpError } from "../api/http.js";
import { endpoints } from "../api/endpoints.js";

export const SORTS = {
  popular: { field: "stars", order: "desc" },
  liked: { field: "likes", order: "desc" },
  recent: { field: "datePublished", order: "desc" },
  name: { field: "name", order: "asc" },
};

export const DEFAULT_SORT = "popular";

export class ItemService {
  constructor(client = http, { resource = endpoints.tools, categoriesResource = endpoints.categories } = {}) {
    this.client = client;
    this.resource = resource;
    this.categoriesResource = categoriesResource;
    this.categoriesRequest = null;
  }

  getCategories() {
    if (!this.categoriesRequest) {
      this.categoriesRequest = this.client
        .get(this.categoriesResource)
        .then(({ data }) => data)
        .catch((error) => {
          this.categoriesRequest = null;
          throw error;
        });
    }
    return this.categoriesRequest;
  }

  async getList({ q = "", category = "", local = false, sort = DEFAULT_SORT, order = "", page = 1, limit = 9 } = {}, { signal } = {}) {
    // categories are needed before the request only when filtering by category,
    // otherwise both requests run in parallel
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

    const [response, allCategories] = await Promise.all([
      this.client.get(this.resource, { params, signal }),
      categoriesRequest,
    ]);
    const total = Number(response.headers["x-total-count"] ?? response.data.length);

    return {
      items: response.data.map((tool) => this.withCategory(tool, allCategories)),
      total,
      page,
      limit,
      pages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  /** Totals for the category filter: one `_limit=1` request per category, read from X-Total-Count. */
  async getCategoryCounts() {
    const categories = await this.getCategories();
    const count = async (params) => {
      const response = await this.client.get(this.resource, { params: { ...params, _page: 1, _limit: 1 } });
      return Number(response.headers["x-total-count"] ?? 0);
    };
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
      this.client.get(`${this.resource}/${id}`, { signal }),
      this.client.get(`${this.resource}/${id}/snippets`, { signal }),
      this.getCategories(),
    ]);
    return { ...this.withCategory(tool, categories), snippets };
  }

  async getBySlug(slug, { signal } = {}) {
    const { data } = await this.client.get(this.resource, { params: { slug }, signal });
    if (!data.length) {
      throw new HttpError("Not found", { kind: "http", status: 404 });
    }
    return this.getById(data[0].id, { signal });
  }

  async setLikes(id, likes) {
    const { data } = await this.client.patch(`${this.resource}/${id}`, { likes });
    return data;
  }

  withCategory(tool, categories) {
    return { ...tool, category: categories.find((item) => item.id === tool.categoryId) ?? null };
  }
}
