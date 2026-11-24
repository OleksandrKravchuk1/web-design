import { h, debounce } from "../utils/dom.js";

export const SEARCH_DEBOUNCE = 300;

/**
 * The catalog filter form: reflects the state in its controls and reports user changes
 * as state patches. Search is debounced; every other control applies immediately.
 */
export class FiltersView {
  constructor(form, { onChange } = {}) {
    this.form = form;
    this.onChange = onChange;
    this.search = form.elements.q;
    this.categories = form.querySelector("[data-categories]");

    this.debouncedSearch = debounce(() => this.emit({ q: this.search.value.trim() }), SEARCH_DEBOUNCE);

    form.addEventListener("input", (event) => {
      if (event.target === this.search) {
        this.debouncedSearch();
      }
    });

    form.addEventListener("change", (event) => {
      const { name } = event.target;
      if (name === "category") {
        this.emit({ category: event.target.value });
      } else if (name === "sort") {
        this.emit({ sort: event.target.value });
      } else if (name === "limit") {
        this.emit({ limit: Number(event.target.value) });
      } else if (name === "local") {
        this.emit({ local: event.target.checked });
      }
    });

    // Enter in the search field / "Apply filters": apply right away, without waiting for the debounce
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      this.debouncedSearch.cancel();
      this.emit({ q: this.search.value.trim() });
    });
  }

  emit(patch) {
    this.onChange?.(patch);
  }

  /** Put the state into the controls (initial load, Back/Forward, reset). */
  sync(state) {
    this.debouncedSearch.cancel();
    if (this.search.value.trim() !== state.q) {
      this.search.value = state.q;
    }
    this.form.elements.sort.value = state.sort;
    this.form.elements.limit.value = String(state.limit);
    this.form.elements.local.checked = state.local;
    this.syncCategory(state.category);
  }

  syncCategory(slug) {
    const radios = [...this.form.querySelectorAll("input[name='category']")];
    const match = radios.find((radio) => radio.value === slug) ?? radios.find((radio) => radio.value === "");
    if (match) {
      match.checked = true;
    }
    this.pendingCategory = slug; // categories may arrive after sync()
  }

  /** Category radios come from the API; counts come from X-Total-Count. */
  renderCategories(categories, counts) {
    this.categories.replaceChildren(
      ...categories.map((category) =>
        h("label", { className: "dt-filters__option" }, [
          h("input", { type: "radio", name: "category", value: category.slug }),
          " ",
          h("span", {}, category.name),
          " ",
          h("data", { value: counts.bySlug[category.slug] }, `(${counts.bySlug[category.slug]})`),
        ]),
      ),
    );
    const allCount = this.form.querySelector("[data-count-all]");
    allCount.value = counts.all;
    allCount.textContent = `(${counts.all})`;
    this.syncCategory(this.pendingCategory ?? "");
  }
}
