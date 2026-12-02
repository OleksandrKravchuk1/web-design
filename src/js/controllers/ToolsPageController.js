import { HashRouter } from "../router/HashRouter.js";
import { LikeStore } from "../services/LikeStore.js";
import { LikeButtons } from "../components/LikeButtons.js";
import { CatalogController } from "./CatalogController.js";
import { DetailsController } from "./DetailsController.js";

export class ToolsPageController {
  constructor(root, { service, t, lang }) {
    this.t = t;
    this.baseTitle = document.title;
    this.sections = [...root.querySelectorAll("[data-route]")];
    this.notFoundHeading = root.querySelector("[data-route='not-found'] h1");
    this.active = null;
    this.listScroll = 0;
    this.openedId = null;

    const likes = new LikeButtons(root, { store: new LikeStore(service), status: root.querySelector("[data-like-status]"), t, lang });
    const likeButton = (tool) => likes.create(tool);

    this.catalog = new CatalogController(root, { service, t, likeButton });
    this.details = new DetailsController(root, {
      service,
      t,
      lang,
      likeButton,
      onMissing: () => this.showNotFound({ focus: true }),
      onTitle: (name) => this.setTitle(name),
    });
    this.router = new HashRouter(
      [
        { path: "/list", handler: ({ initial }) => this.showList({ initial }) },
        { path: "/item/:id", handler: ({ params, initial }) => this.showItem(params[0], { initial }) },
      ],
      { notFound: ({ initial }) => this.showNotFound({ focus: !initial }) },
    );
  }

  mount() {
    this.catalog.mount();
    this.router.start();
  }

  activate(name) {
    if (this.active === "list" && name !== "list") {
      this.listScroll = window.scrollY;
      this.catalog.hide();
    }
    if (name !== "details") {
      this.details.hide();
    }
    this.sections.forEach((section) => (section.hidden = section.dataset.route !== name));
    this.active = name;
  }

  setTitle(prefix) {
    document.title = prefix ? `${prefix} — ${this.baseTitle}` : this.baseTitle;
  }

  scrollTo(top) {
    window.scrollTo({ top, behavior: "instant" });
  }

  showList({ initial }) {
    this.activate("list");
    this.setTitle("");
    this.catalog.show();
    if (!initial) {
      this.scrollTo(this.listScroll);
      this.catalog.focus(this.openedId);
    }
  }

  showItem(id, { initial }) {
    if (!/^\d+$/.test(id)) {
      this.showNotFound({ focus: !initial });
      return;
    }
    this.activate("details");
    this.openedId = id;
    this.setTitle("");
    if (!initial) {
      this.scrollTo(0);
    }
    this.details.load(id, { focus: !initial });
  }

  showNotFound({ focus }) {
    this.activate("not-found");
    this.setTitle(this.t("notFound.title"));
    if (focus) {
      this.scrollTo(0);
      this.notFoundHeading.focus({ preventScroll: true });
    }
  }
}
