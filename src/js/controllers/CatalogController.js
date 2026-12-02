import { ListView } from "../views/ListView.js";
import { FiltersView } from "../views/FiltersView.js";
import { Paginator } from "../components/Paginator.js";
import { readState, writeState, DEFAULTS } from "../utils/queryState.js";

const VIEW_KEY = "dt-catalog-view";
const MAX_SKELETONS = 9;

export class CatalogController {
  constructor(root, { service, t, likeButton }) {
    this.root = root;
    this.service = service;
    this.t = t;
    this.state = readState();
    this.request = null;
    this.active = false;
    this.stale = true;
    this.categoriesLoaded = false;

    const $ = (selector) => root.querySelector(selector);
    this.region = $("[data-catalog]");
    this.countShown = $("[data-count-shown]");
    this.countTotal = $("[data-count-total]");

    this.list = new ListView(
      { region: this.region, list: $("[data-catalog-list]"), empty: $("[data-catalog-empty]"), error: $("[data-catalog-error]") },
      { t, likeButton, toolUrl: (tool) => `#/item/${tool.id}`, onRetry: () => this.load() },
    );
    this.filters = new FiltersView($("[data-catalog-filters]"), { onChange: (patch) => this.update(patch) });
    this.paginator = new Paginator($("[data-catalog-pagination]"), { t, onChange: (page) => this.goToPage(page) });

    this.bindLinks($("[data-catalog-empty]"));
    this.bindViewToggle($("[data-view-toggle]"), $("[data-catalog-list]"));
  }

  mount() {
    writeState(this.state, { replace: true });
    this.filters.sync(this.state);

    window.addEventListener("popstate", () => {
      const next = readState();
      if (Object.keys(next).every((key) => next[key] === this.state[key])) {
        return;
      }
      this.state = next;
      this.filters.sync(this.state);
      if (this.active) {
        this.load();
      } else {
        this.stale = true;
      }
    });
  }

  show() {
    this.active = true;
    if (!this.categoriesLoaded) {
      this.loadCategories();
    }
    if (this.stale) {
      this.load();
    }
  }

  hide() {
    this.active = false;
  }

  focus(openedId) {
    const link = openedId ? this.region.querySelector(`a[href="#/item/${openedId}"]`) : null;
    (link ?? this.region).focus({ preventScroll: true });
  }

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
    this.categoriesLoaded = true;
    try {
      const [categories, counts] = await Promise.all([this.service.getCategories(), this.service.getCategoryCounts()]);
      this.filters.renderCategories(categories, counts);
    } catch {
      this.categoriesLoaded = false;
    }
  }

  async load() {
    this.stale = false;
    this.request?.abort();
    const request = new AbortController();
    this.request = request;

    const state = this.state;
    this.list.renderLoading(Math.min(state.limit, MAX_SKELETONS));

    try {
      const result = await this.service.getList(state, { signal: request.signal });
      if (request !== this.request) {
        return;
      }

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
      this.stale = true;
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
    } catch {}
    apply(saved);

    group.addEventListener("click", (event) => {
      const button = event.target.closest("[data-view]");
      if (!button) {
        return;
      }
      apply(button.dataset.view);
      try {
        localStorage.setItem(VIEW_KEY, button.dataset.view);
      } catch {}
    });
  }
}
