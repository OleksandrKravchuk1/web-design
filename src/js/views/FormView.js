import { debounce } from "../utils/dom.js";

const DRAFT_DELAY = 300;

export class FormView {
  constructor(form, { service, storageKey, t, customRules = {}, messages = {} }) {
    this.form = form;
    this.service = service;
    this.storageKey = storageKey;
    this.t = t ?? ((key) => key);
    this.customRules = customRules;
    this.messages = messages;
    this.status = form.querySelector("[data-status]");
    this.submitButton = form.querySelector("[type='submit']");
    this.draft = null;

    this.form.setAttribute("novalidate", "");
    this.linkErrorBoxes();
    this.restoreDraft();
    this.updateCounters();

    const saveDraft = debounce(() => this.saveDraft(), DRAFT_DELAY);

    this.form.addEventListener("input", (event) => {
      this.updateCounters();
      saveDraft();
      if (event.target.getAttribute("aria-invalid") === "true") {
        this.validateField(event.target);
      }
    });

    this.form.addEventListener("focusout", (event) => {
      const field = event.target;
      const filled = field.type !== "checkbox" && field.value !== "";
      if (field.name && (filled || field.getAttribute("aria-invalid") === "true")) {
        this.validateField(field);
      }
    });

    this.form.addEventListener("reset", () => {
      saveDraft.cancel();
      this.clearDraft();
      this.fields().forEach((field) => this.showError(field, ""));
      this.setStatus("");
      setTimeout(() => this.updateCounters());
    });

    this.form.addEventListener("submit", (event) => this.handleSubmit(event));
  }

  fields() {
    return [...this.form.elements].filter((el) => el.name && el.type !== "submit" && el.type !== "reset" && el.type !== "button");
  }

  values() {
    return Object.fromEntries(
      this.fields().map((field) => [field.name, field.type === "checkbox" ? field.checked : field.value]),
    );
  }

  errorBox(field) {
    return this.form.querySelector(`[data-error-for="${field.name}"]`);
  }

  linkErrorBoxes() {
    this.fields().forEach((field) => {
      const box = this.errorBox(field);
      if (!box) {
        return;
      }
      box.id ||= `${field.id || field.name}-error`;
      const describedBy = new Set((field.getAttribute("aria-describedby") ?? "").split(" ").filter(Boolean));
      describedBy.add(box.id);
      field.setAttribute("aria-describedby", [...describedBy].join(" "));
    });
  }

  saveDraft() {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.values()));
    } catch {}
  }

  restoreDraft() {
    try {
      this.draft = JSON.parse(localStorage.getItem(this.storageKey) ?? "null");
    } catch {
      this.draft = null;
    }
    if (!this.draft) {
      return;
    }
    this.applyDraft();
    this.setStatus(this.t("suggest.status.restored"));
  }

  applyDraft(names = null) {
    if (!this.draft) {
      return;
    }
    this.fields()
      .filter((field) => !names || names.includes(field.name))
      .forEach((field) => {
        if (!Object.hasOwn(this.draft, field.name)) {
          return;
        }
        if (field.type === "checkbox") {
          field.checked = Boolean(this.draft[field.name]);
        } else {
          field.value = this.draft[field.name];
        }
      });
    this.updateCounters();
  }

  clearDraft() {
    this.draft = null;
    try {
      localStorage.removeItem(this.storageKey);
    } catch {}
  }

  applyCustomValidity(field) {
    field.setCustomValidity("");
    const value = field.value ?? "";

    if (field.minLength > 0 && value.length > 0 && value.length < field.minLength) {
      field.setCustomValidity(this.format("suggest.errors.tooShort", { n: field.minLength }));
      return;
    }
    if (field.maxLength > 0 && value.length > field.maxLength) {
      field.setCustomValidity(this.format("suggest.errors.tooLong", { n: field.maxLength }));
      return;
    }

    const rule = this.customRules[field.name];
    const key = rule && value ? rule(field) : "";
    if (key) {
      field.setCustomValidity(this.t(key));
    }
  }

  validateField(field) {
    this.applyCustomValidity(field);
    const valid = field.checkValidity();
    this.showError(field, valid ? "" : this.messageFor(field));
    return valid;
  }

  validate() {
    let firstInvalid = null;
    this.fields().forEach((field) => {
      if (!this.validateField(field) && !firstInvalid) {
        firstInvalid = field;
      }
    });
    firstInvalid?.focus();
    return !firstInvalid;
  }

  messageFor(field) {
    const v = field.validity;
    const own = this.messages[field.name] ?? {};
    const pick = (state, fallback, vars) => this.format(own[state] ?? fallback, vars);

    if (v.valueMissing) {
      return pick("valueMissing", field.type === "checkbox" ? "suggest.errors.consent" : "suggest.errors.required");
    }
    if (v.typeMismatch) {
      return pick("typeMismatch", field.type === "email" ? "suggest.errors.email" : "suggest.errors.url");
    }
    if (v.patternMismatch) {
      return pick("patternMismatch", "suggest.errors.pattern");
    }
    if (v.tooShort) {
      return pick("tooShort", "suggest.errors.tooShort", { n: field.minLength });
    }
    if (v.tooLong) {
      return pick("tooLong", "suggest.errors.tooLong", { n: field.maxLength });
    }
    if (v.rangeUnderflow) {
      return pick("rangeUnderflow", "suggest.errors.min", { n: field.min });
    }
    if (v.rangeOverflow) {
      return pick("rangeOverflow", "suggest.errors.max", { n: field.max });
    }
    if (v.stepMismatch || v.badInput) {
      return pick("badInput", "suggest.errors.number");
    }
    if (v.customError) {
      return field.validationMessage;
    }
    return this.t("suggest.errors.invalid");
  }

  showError(field, message) {
    field.setAttribute("aria-invalid", message ? "true" : "false");
    const box = this.errorBox(field);
    if (box) {
      box.textContent = message;
    }
  }

  format(key, vars = {}) {
    return Object.entries(vars).reduce((text, [name, value]) => text.replaceAll(`{${name}}`, value), this.t(key));
  }

  setStatus(message, kind = "info") {
    if (!this.status) {
      return;
    }
    this.status.textContent = message;
    this.status.dataset.kind = kind;
  }

  updateCounters() {
    this.form.querySelectorAll("[data-counter-for]").forEach((counter) => {
      const field = this.form.elements[counter.dataset.counterFor];
      counter.value = `${field.value.length} / ${field.maxLength}`;
      counter.textContent = counter.value;
    });
  }

  async handleSubmit(event) {
    event.preventDefault();
    if (!this.validate()) {
      this.setStatus(this.t("suggest.status.invalid"), "error");
      return;
    }

    this.submitButton.disabled = true;
    this.form.setAttribute("aria-busy", "true");
    this.setStatus(this.t("suggest.status.sending"));

    try {
      const created = await this.service.create(this.values());
      this.clearDraft();
      this.form.reset();
      this.setStatus(this.format("suggest.status.sent", { id: created.id }), "success");
    } catch (error) {
      this.setStatus(`${this.t("suggest.status.failed")} ${error.message}`, "error");
    } finally {
      this.submitButton.disabled = false;
      this.form.removeAttribute("aria-busy");
    }
  }
}
