import { FormView } from "../views/FormView.js";
import { h } from "../utils/dom.js";

export const DRAFT_KEY = "draft:suggestion";

export class SuggestController {
  constructor(form, { suggestions, tools, t }) {
    this.form = form;
    this.tools = tools;
    this.t = t;
    this.view = new FormView(form, {
      service: suggestions,
      storageKey: DRAFT_KEY,
      t,
      customRules: {
        url: (field) => (field.validity.typeMismatch || /^https:\/\//i.test(field.value) ? "" : "suggest.errors.https"),
      },
      messages: {
        github: { patternMismatch: "suggest.errors.github" },
      },
    });
  }

  async mount() {
    const select = this.form.elements.category;
    try {
      const categories = await this.tools.getCategories();
      select.append(...categories.map((category) => h("option", { value: category.slug }, category.name)));
      this.view.applyDraft(["category"]);
    } catch (error) {
      this.view.setStatus(`${this.t("suggest.status.categoriesFailed")} ${error.message}`, "error");
    }
  }
}
