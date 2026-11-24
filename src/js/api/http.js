import axios from "axios";

export class HttpError extends Error {
  constructor(message, { kind, status = 0 } = {}) {
    super(message);
    this.name = "HttpError";
    this.kind = kind;
    this.status = status;
  }

  get isCanceled() {
    return this.kind === "canceled";
  }
}

export class HttpClient {
  constructor(baseURL, { timeout = 8000 } = {}) {
    this.instance = axios.create({ baseURL, timeout });
    this.instance.interceptors.response.use(
      (response) => response,
      (error) => Promise.reject(HttpClient.normalize(error)),
    );
  }

  static normalize(error) {
    if (axios.isCancel(error)) {
      return new HttpError("Request canceled", { kind: "canceled" });
    }
    if (error.response) {
      const { status } = error.response;
      const message = status === 404 ? "Not found" : `Request failed with status ${status}`;
      return new HttpError(message, { kind: "http", status });
    }
    if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
      return new HttpError("Request timed out", { kind: "timeout" });
    }
    return new HttpError("Network error. Is the API running?", { kind: "network" });
  }

  get(url, config) {
    return this.instance.get(url, config);
  }

  post(url, data, config) {
    return this.instance.post(url, data, config);
  }

  patch(url, data, config) {
    return this.instance.patch(url, data, config);
  }
}

const API_URL = import.meta.env?.VITE_API_URL ?? "http://localhost:5174";

export const http = new HttpClient(API_URL);
