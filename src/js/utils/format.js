import dayjs from "dayjs";
import "dayjs/locale/uk";

export const formatDate = (value, lang = "en") => dayjs(value).locale(lang).format("D MMM YYYY");

export const formatNumber = (value, lang = "en") => new Intl.NumberFormat(lang).format(value);
