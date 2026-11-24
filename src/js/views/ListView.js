import { h } from "../utils/dom.js";

/**
 * Knows only the DOM of the catalog: skeletons, cards, empty and error states.
 * Gets plain tool objects; has no idea where they come from.
 */
export class ListView {
  constructor({ region, list, empty, error }, { t, toolUrl, onRetry } = {}) {
    this.region = region; // wrapper with aria-busy
    this.list = list; // <ol>
    this.empty = empty; // <section> "No matching…"
    this.error = error; // <section role="alert"> with [data-error-message] and [data-action="retry"]
    this.t = t ?? ((key) => key);
    this.toolUrl = toolUrl ?? ((tool) => `./tool.html?tool=${encodeURIComponent(tool.slug)}`);

    this.error.querySelector("[data-action='retry']")?.addEventListener("click", () => onRetry?.());
  }

  setBusy(busy) {
    this.region.setAttribute("aria-busy", String(busy));
  }

  show(part) {
    this.list.hidden = part !== "list";
    this.empty.hidden = part !== "empty";
    this.error.hidden = part !== "error";
  }

  renderLoading(count = 6) {
    this.setBusy(true);
    this.show("list");
    this.list.replaceChildren(
      ...Array.from({ length: count }, () =>
        h("li", { className: "dt-grid__item", "aria-hidden": "true" }, h("div", { className: "dt-tool-card dt-tool-card--skeleton" })),
      ),
    );
  }

  renderError(message) {
    this.setBusy(false);
    this.list.replaceChildren();
    this.error.querySelector("[data-error-message]").textContent = message;
    this.show("error");
  }

  renderEmpty() {
    this.setBusy(false);
    this.list.replaceChildren();
    this.show("empty");
  }

  render(items) {
    if (!items.length) {
      this.renderEmpty();
      return;
    }
    this.setBusy(false);
    this.list.replaceChildren(...items.map((tool, index) => h("li", { className: "dt-grid__item" }, this.card(tool, index === 0))));
    this.show("list");
  }

  card(tool, highlight) {
    const titleId = `tool-title-${tool.slug}`;
    const category = tool.category
      ? h("p", { className: "dt-tool-card__category" }, h("a", { className: "dt-pill", href: `./tools.html?category=${encodeURIComponent(tool.category.slug)}`, dataset: { category: tool.category.slug } }, tool.category.name))
      : null;

    return h(
      "article",
      { className: `dt-tool-card dt-tool-card--catalog${highlight ? " dt-tool-card--highlight" : ""} is-appearing`, "aria-labelledby": titleId, dataset: { id: tool.id } },
      [
        category,
        h("h2", { className: "dt-tool-card__title", id: titleId }, tool.name),
        h("p", { className: "dt-tool-card__description" }, tool.description),
        h("ul", { className: "dt-tool-card__tags" }, [
          ...tool.badges.map((badge) => h("li", { className: "dt-tool-card__tag" }, badge)),
          h("li", { className: "dt-tool-card__tag dt-tool-card__tag--trait" }, tool.trait),
        ]),
        h("footer", { className: "dt-tool-card__footer" }, [
          h("p", { className: "dt-tool-card__note" }, tool.note),
          h("a", { className: `dt-button ${highlight ? "dt-button--accent" : "dt-button--secondary"}`, href: this.toolUrl(tool), "aria-describedby": titleId }, this.t("tool.launch")),
        ]),
      ],
    );
  }
}
