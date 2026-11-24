import { ListView } from "../views/ListView.js";
import { FiltersView } from "../views/FiltersView.js";
import { Paginator } from "../components/Paginator.js";
import { readState, writeState, DEFAULTS } from "../utils/queryState.js";

const VIEW_KEY = "dt-catalog-view";
const MAX_SKELETONS = 9;

/**
 * tools.html: state lives in the URL, the service brings a ready page from the API,
 * views draw it. Only the latest request is allowed to render.
 */
export class CatalogController {
  constructor(root, { service, t }) {
    this.root = root;
    this.service = service;
    this.t = t;
    this.state = readState();
    this.request = null;

    const $ = (selector) => root.querySelector(selector);
    this.region = $("[data-catalog]");
    this.countShown = $("[data-count-shown]");
    this.countTotal = $("[data-count-total]");

    this.list = new ListView(
      { region: this.region, list: $("[data-catalog-list]"), empty: $("[data-catalog-empty]"), error: $("[data-catalog-error]") },
      { t, onRetry: () => this.load() },
    );
    this.filters = new FiltersView($("[data-catalog-filters]"), { onChange: (patch) => this.update(patch) });
    this.paginator = new Paginator($("[data-catalog-pagination]"), { t, onChange: (page) => this.goToPage(page) });

    this.bindLinks($("[data-catalog-empty]"));
    this.bindViewToggle($("[data-view-toggle]"), $("[data-catalog-list]"));
  }

  mount() {
    writeState(this.state, { replace: true }); // normalize invalid values in the URL
    this.filters.sync(this.state);
    this.loadCategories();
    this.load();

    window.addEventListener("popstate", () => {
      this.state = readState();
      this.filters.sync(this.state);
      this.load();
    });
  }

  /** Any filter change resets to page 1; only pagination keeps the page. */
  update(patch, { keepPage = false, replace = false } = {}) {
    const next = { ...this.state, ...patch, page: keepPage ? patch.page ?? this.state.page : 1 };
    const changed = Object.keys(next).some((key) => next[key] !== this.state[key]);
    if (!changed) {
      return;
    }
    this.state = next;
    writeState(this.state, { replace });
    this.load();
  }

  goToPage(page) {
    this.update({ page }, { keepPage: true });
    this.region.focus({ preventScroll: true });
    this.region.scrollIntoView({ block: "start", behavior: "smooth" });
  }

  reset() {
    this.state = { ...DEFAULTS };
    writeState(this.state);
    this.filters.sync(this.state);
    this.load();
  }

  async loadCategories() {
    try {
      const [categories, counts] = await Promise.all([this.service.getCategories(), this.service.getCategoryCounts()]);
      this.filters.renderCategories(categories, counts);
    } catch {
      // the list shows the error state with Retry; the filter keeps only "All"
    }
  }

  async load() {
    this.request?.abort(); // an outdated request must not overwrite a newer result
    const request = new AbortController();
    this.request = request;

    const state = this.state;
    this.list.renderLoading(Math.min(state.limit, MAX_SKELETONS));

    try {
      const result = await this.service.getList(state, { signal: request.signal });
      if (request !== this.request) {
        return;
      }

      // ?page=9 when only 4 pages exist: go to the last page instead of showing "nothing found"
      if (!result.items.length && result.total > 0 && state.page > result.pages) {
        this.update({ page: result.pages }, { keepPage: true, replace: true });
        return;
      }

      this.list.render(result.items);
      this.paginator.render(result);
      this.renderCount(result.items.length, result.total);
    } catch (error) {
      if (error.isCanceled || request !== this.request) {
        return;
      }
      this.list.renderError(error.message);
      this.paginator.render({ page: 1, total: 0, limit: state.limit });
      this.renderCount(0, 0);
    }
  }

  renderCount(shown, total) {
    this.countShown.value = shown;
    this.countShown.textContent = shown;
    this.countTotal.value = total;
    this.countTotal.textContent = total;
  }

  /** "Reset Filters" and category pills inside cards work without a page reload. */
  bindLinks(empty) {
    empty.querySelector("[data-action='reset']")?.addEventListener("click", (event) => {
      event.preventDefault();
      this.reset();
    });

    this.region.addEventListener("click", (event) => {
      const pill = event.target.closest("a[data-category]");
      if (pill) {
        event.preventDefault();
        this.filters.syncCategory(pill.dataset.category);
        this.update({ category: pill.dataset.category });
      }
    });
  }

  bindViewToggle(group, list) {
    const buttons = [...group.querySelectorAll("[data-view]")];
    const apply = (view) => {
      list.classList.toggle("dt-grid--list", view === "list");
      buttons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.view === view)));
    };

    let saved = "grid";
    try {
      saved = localStorage.getItem(VIEW_KEY) ?? "grid";
    } catch {
      // storage may be unavailable
    }
    apply(saved);

    group.addEventListener("click", (event) => {
      const button = event.target.closest("[data-view]");
      if (!button) {
        return;
      }
      apply(button.dataset.view);
      try {
        localStorage.setItem(VIEW_KEY, button.dataset.view);
      } catch {
        // storage may be unavailable
      }
    });
  }
}
