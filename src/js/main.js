import "../styles/main.scss";
import { I18n } from "./core/i18n.js";
import { ItemService } from "./services/ItemService.js";
import { CatalogController } from "./controllers/CatalogController.js";

const i18n = new I18n();
i18n.apply();
const t = (key) => i18n.t(key);

const catalog = document.querySelector("[data-page='catalog']");
if (catalog) {
  new CatalogController(catalog, { service: new ItemService(), t }).mount();
}
