import { SORTS, DEFAULT_SORT } from "../services/ItemService.js";

export const LIMITS = [9, 18, 36];

export const DEFAULTS = Object.freeze({
  q: "",
  category: "",
  local: false,
  sort: DEFAULT_SORT,
  page: 1,
  limit: LIMITS[0],
});

const KEYS = Object.keys(DEFAULTS);

const toPositiveInt = (value, fallback) => {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : fallback;
};

/** The URL is the source of truth: any value that fails validation falls back to its default. */
export function readState(search = window.location.search) {
  const params = new URLSearchParams(search);
  const limit = toPositiveInt(params.get("limit"), DEFAULTS.limit);
  const sort = params.get("sort");

  return {
    q: (params.get("q") ?? "").trim(),
    category: params.get("category") ?? "",
    local: params.get("local") === "1",
    sort: Object.hasOwn(SORTS, sort) ? sort : DEFAULTS.sort,
    page: toPositiveInt(params.get("page"), DEFAULTS.page),
    limit: LIMITS.includes(limit) ? limit : DEFAULTS.limit,
  };
}

/** Only non-default values go to the URL; foreign params (e.g. ?lang=uk) are kept. */
export function toSearch(state, base = window.location.search) {
  const params = new URLSearchParams(base);
  KEYS.forEach((key) => params.delete(key));

  KEYS.forEach((key) => {
    const value = state[key];
    if (value === DEFAULTS[key] || value === "" || value === false) {
      return;
    }
    params.set(key, value === true ? "1" : String(value));
  });

  const search = params.toString();
  return search ? `?${search}` : "";
}

export function writeState(state, { replace = false } = {}) {
  const url = `${window.location.pathname}${toSearch(state)}${window.location.hash}`;
  if (url === `${window.location.pathname}${window.location.search}${window.location.hash}`) {
    return;
  }
  if (replace) {
    window.history.replaceState(state, "", url);
  } else {
    window.history.pushState(state, "", url);
  }
}
