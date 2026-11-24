import { h } from "../utils/dom.js";

/** Knows only about pages: how many, which one is current, which buttons to draw. */
export class Paginator {
  constructor(root, { onChange, t } = {}) {
    this.root = root; // <nav> landmark
    this.list = root.querySelector("ul");
    this.onChange = onChange;
    this.t = t ?? ((key) => key);

    this.root.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-page]");
      if (button && !button.disabled && !button.hasAttribute("aria-current")) {
        this.onChange?.(Number(button.dataset.page));
      }
    });
  }

  static pageCount(total, limit) {
    return Math.max(1, Math.ceil(total / limit));
  }

  render({ page, total, limit }) {
    const pages = Paginator.pageCount(total, limit);
    this.root.hidden = pages <= 1;
    if (pages <= 1) {
      this.list.replaceChildren();
      return;
    }

    const button = (target, label, { disabled = false, step = false, ariaLabel = null } = {}) =>
      h("li", { className: "dt-pagination__item" }, h("button", {
        className: "dt-pagination__link",
        type: "button",
        dataset: { page: target },
        disabled,
        "aria-label": ariaLabel,
        "aria-current": !step && target === page ? "page" : null,
      }, label));

    this.list.replaceChildren(
      button(page - 1, this.t("tools.pagination.previous"), { disabled: page === 1, step: true }),
      ...Array.from({ length: pages }, (_, index) =>
        button(index + 1, index + 1, { ariaLabel: `${this.t("tools.pagination.page")} ${index + 1}` }),
      ),
      button(page + 1, this.t("tools.pagination.next"), { disabled: page === pages, step: true }),
    );
  }
}
