import { h } from "../utils/dom.js";
import { formatNumber } from "../utils/format.js";

const MESSAGE_DURATION = 5000;

export class LikeButtons {
  constructor(root, { store, status, t, lang }) {
    this.root = root;
    this.store = store;
    this.status = status;
    this.t = t ?? ((key) => key);
    this.lang = lang;
    this.timer = null;

    root.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-like-id]");
      if (button) {
        this.showMessage("");
        this.store.toggle(Number(button.dataset.likeId), Number(button.dataset.likes));
      }
    });

    store.subscribe((id, state, error) => {
      this.root.querySelectorAll(`button[data-like-id="${id}"]`).forEach((button) => this.paint(button, state));
      if (error) {
        this.showMessage(`${this.t("like.error")} ${error.message}`);
      }
    });
  }

  create({ id, name, likes }) {
    const button = h("button", { className: "dt-like", type: "button", dataset: { likeId: id, likeName: name } }, [
      h("span", { className: "dt-like__icon", "aria-hidden": "true" }, "♥"),
      h("span", { className: "dt-like__count" }),
    ]);
    this.paint(button, this.store.state(id, likes));
    return button;
  }

  paint(button, { likes, liked, pending }) {
    const count = formatNumber(likes, this.lang);
    button.dataset.likes = likes;
    button.setAttribute("aria-pressed", String(liked));
    button.setAttribute("aria-disabled", String(pending));
    button.setAttribute("aria-label", this.t("like.label").replace("{name}", button.dataset.likeName).replace("{count}", count));
    button.querySelector(".dt-like__count").textContent = count;
  }

  showMessage(message) {
    clearTimeout(this.timer);
    this.status.textContent = message;
    if (message) {
      this.timer = setTimeout(() => (this.status.textContent = ""), MESSAGE_DURATION);
    }
  }
}
