import { http } from "../api/http.js";
import { endpoints } from "../api/endpoints.js";

export class SuggestionService {
  constructor(client = http, { resource = endpoints.suggestions } = {}) {
    this.client = client;
    this.resource = resource;
  }

  async create(values) {
    const payload = { ...values, createdAt: new Date().toISOString() };
    const { data } = await this.client.post(this.resource, payload);
    return data;
  }
}
