import { h } from "../utils/dom.js";
import { toSearch, DEFAULTS } from "../utils/queryState.js";
import { formatDate, formatNumber } from "../utils/format.js";

const WORKSPACES = { "json-formatter": "./tool.html?tool=json-formatter" };
const COPY_RESET_DELAY = 2000;

export class DetailsView {
  constructor({ region, content, error }, { t, lang, likeButton, onRetry } = {}) {
    this.region = region;
    this.content = content;
    this.error = error;
    this.t = t ?? ((key) => key);
    this.lang = lang;
    this.likeButton = likeButton;

    this.error.querySelector("[data-action='retry']").addEventListener("click", () => onRetry?.());
  }

  show(part) {
    this.content.hidden = part !== "content";
    this.error.hidden = part !== "error";
  }

  renderLoading() {
    this.region.setAttribute("aria-busy", "true");
    this.content.replaceChildren(
      ...Array.from({ length: 2 }, () => h("div", { className: "dt-tool-card dt-tool-card--skeleton", "aria-hidden": "true" })),
    );
    this.show("content");
  }

  renderError(message) {
    this.region.setAttribute("aria-busy", "false");
    this.content.replaceChildren();
    this.error.querySelector("[data-error-message]").textContent = message;
    this.show("error");
  }

  render(tool) {
    this.region.setAttribute("aria-busy", "false");
    this.heading = h("h1", { className: "dt-details__title", tabindex: "-1" }, tool.name);
    this.content.replaceChildren(this.header(tool), this.facts(tool), this.about(tool), this.snippets(tool.snippets));
    this.show("content");
  }

  focusHeading() {
    this.heading?.focus({ preventScroll: true });
  }

  header(tool) {
    const crumb = (child) => h("li", { className: "dt-breadcrumbs__item" }, child);
    const category = tool.category
      ? h("a", { className: "dt-pill", href: `./tools.html${toSearch({ ...DEFAULTS, category: tool.category.slug }, "")}#/list` }, tool.category.name)
      : null;
    const workspace = WORKSPACES[tool.slug];

    return h("header", { className: "dt-details__header" }, [
      h(
        "nav",
        { className: "dt-breadcrumbs", "aria-label": this.t("breadcrumbs.label") },
        h("ol", { className: "dt-breadcrumbs__list" }, [
          crumb(h("a", { className: "dt-breadcrumbs__link", href: "#/list" }, this.t("tools.breadcrumb"))),
          crumb(h("span", { className: "dt-breadcrumbs__current", "aria-current": "page" }, tool.shortName)),
        ]),
      ),
      category,
      this.heading,
      h("p", { className: "dt-details__lead" }, tool.description),
      h("p", { className: "dt-details__actions" }, [
        this.likeButton?.(tool),
        workspace ? h("a", { className: "dt-button dt-button--accent", href: workspace }, this.t("details.workspace")) : null,
        h("a", { className: "dt-button dt-button--secondary", href: "#/list" }, this.t("details.back")),
      ]),
    ]);
  }

  facts(tool) {
    const rows = [
      ["version", `v${tool.version}`],
      ["released", h("time", { datetime: tool.datePublished }, formatDate(tool.datePublished, this.lang))],
      ["stars", `★ ${formatNumber(tool.stars, this.lang)}`],
      ["runs", this.t(tool.local ? "details.local" : "details.network")],
    ];
    return h(
      "dl",
      { className: "dt-details__facts" },
      rows.map(([key, value]) => h("div", { className: "dt-fact" }, [h("dt", {}, this.t(`details.facts.${key}`)), h("dd", {}, value)])),
    );
  }

  about(tool) {
    const tags = (items) => h("ul", { className: "dt-tool-card__tags" }, items.map((item) => h("li", { className: "dt-tool-card__tag" }, item)));
    return h("section", { className: "dt-panel", "aria-labelledby": "details-about" }, [
      h("h2", { className: "dt-panel__title", id: "details-about" }, this.t("details.about")),
      h("p", { className: "dt-panel__lead" }, tool.summary),
      tags(tool.highlights),
      tags([...tool.badges, tool.trait]),
      h("p", { className: "dt-panel__note" }, tool.note),
    ]);
  }

  snippets(items) {
    return h("section", { className: "dt-details__snippets", "aria-labelledby": "details-snippets" }, [
      h("h2", { className: "dt-panel__title", id: "details-snippets" }, this.t("details.snippets")),
      items.length
        ? h("ul", { className: "dt-details__list" }, items.map((item) => h("li", {}, this.snippet(item))))
        : h("p", { className: "dt-panel__lead" }, this.t("details.noSnippets")),
    ]);
  }

  snippet({ title, language, code }) {
    const copy = h(
      "button",
      { className: "dt-button dt-button--ghost", type: "button", "aria-label": `${this.t("details.copy")}: ${title}` },
      this.t("details.copy"),
    );
    copy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(code);
        copy.textContent = this.t("details.copied");
      } catch {
        copy.textContent = this.t("details.copyFailed");
      }
      setTimeout(() => (copy.textContent = this.t("details.copy")), COPY_RESET_DELAY);
    });

    return h("figure", { className: "dt-snippet" }, [
      h("figcaption", { className: "dt-snippet__caption" }, [
        h("span", { className: "dt-snippet__title" }, title),
        h("span", { className: "dt-snippet__language" }, language),
        copy,
      ]),
      h("pre", { className: "dt-snippet__code", tabindex: "0" }, h("code", {}, code)),
    ]);
  }
}
