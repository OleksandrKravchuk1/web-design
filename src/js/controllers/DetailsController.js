import { DetailsView } from "../views/DetailsView.js";

export class DetailsController {
  constructor(root, { service, t, lang, likeButton, onMissing, onTitle }) {
    this.service = service;
    this.onMissing = onMissing;
    this.onTitle = onTitle;
    this.request = null;
    this.id = null;

    const region = root.querySelector("[data-details]");
    this.view = new DetailsView(
      { region, content: region.querySelector("[data-details-content]"), error: region.querySelector("[data-details-error]") },
      { t, lang, likeButton, onRetry: () => this.load(this.id, { focus: true }) },
    );
  }

  hide() {
    this.request?.abort();
    this.request = null;
  }

  async load(id, { focus = false } = {}) {
    this.request?.abort();
    const request = new AbortController();
    this.request = request;
    this.id = id;
    this.view.renderLoading();

    try {
      const tool = await this.service.getById(id, { signal: request.signal });
      if (request !== this.request) {
        return;
      }
      this.view.render(tool);
      this.onTitle?.(tool.name);
      if (focus) {
        this.view.focusHeading();
      }
    } catch (error) {
      if (error.isCanceled || request !== this.request) {
        return;
      }
      if (error.status === 404) {
        this.onMissing?.();
        return;
      }
      this.view.renderError(error.message);
    }
  }
}
