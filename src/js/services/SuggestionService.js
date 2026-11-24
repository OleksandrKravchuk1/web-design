import { http } from "../api/http.js";
import { endpoints } from "../api/endpoints.js";

const trimmed = (value) => (typeof value === "string" ? value.trim() : value);

export class SuggestionService {
  constructor(client = http, { resource = endpoints.suggestions } = {}) {
    this.client = client;
    this.resource = resource;
  }

  toRecord(values) {
    const github = trimmed(values.github ?? "").replace(/^@/, "");
    return {
      name: trimmed(values.name),
      category: values.category,
      email: trimmed(values.email),
      github: github || null,
      url: trimmed(values.url ?? "") || null,
      usesPerWeek: Number(values.usesPerWeek),
      description: trimmed(values.description),
      consent: Boolean(values.consent),
      status: "new",
      createdAt: new Date().toISOString(),
    };
  }

  async create(values) {
    const { data } = await this.client.post(this.resource, this.toRecord(values));
    return data;
  }
}
