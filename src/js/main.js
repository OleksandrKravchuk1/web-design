import "../styles/main.scss";
import { I18n } from "./core/i18n.js";
import { ItemService } from "./services/ItemService.js";
import { SuggestionService } from "./services/SuggestionService.js";
import { CatalogController } from "./controllers/CatalogController.js";
import { SuggestController } from "./controllers/SuggestController.js";

const i18n = new I18n();
i18n.apply();
const t = (key) => i18n.t(key);
const tools = new ItemService();

const catalog = document.querySelector("[data-page='catalog']");
if (catalog) {
  new CatalogController(catalog, { service: tools, t }).mount();
}

const suggestForm = document.querySelector("[data-suggest-form]");
if (suggestForm) {
  new SuggestController(suggestForm, { suggestions: new SuggestionService(), tools, t }).mount();
}
