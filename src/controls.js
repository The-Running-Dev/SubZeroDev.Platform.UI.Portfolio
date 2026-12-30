import React from "react";
import { names } from "./elements.js";
import { checked, validateReaderModeViewModelV1, validateTextSizeViewModelV1 } from "./validation.js";

export function TextSizeControl({ model, value, onChange, presentation = "choices" }) {
  checked(model, "text-size", validateTextSizeViewModelV1);
  if (presentation === "cycle") {
    const at = model.choices.findIndex((choice) => choice.id === value);
    // A value that is not a choice leads to the first one.
    const next = model.choices[(at + 1) % model.choices.length];
    return React.createElement("button", {
      type: "button",
      className: "szd-portfolio-text-size-cycle",
      "data-szd-portfolio-text-size-value": model.choices[at]?.id,
      onClick: () => onChange(next.id),
    }, React.createElement("span", null, at < 0 ? model.label : `${model.label}: ${model.choices[at].label}`));
  }
  return React.createElement("div", { className: "szd-portfolio-text-size", role: "radiogroup", "aria-label": model.label }, model.choices.map((choice) => {
    const selected = choice.id === value;
    return React.createElement("button", {
      type: "button",
      key: choice.id,
      className: "szd-portfolio-text-size-choice",
      role: "radio",
      "aria-checked": selected,
      "data-szd-portfolio-selected": selected ? "true" : undefined,
      onClick: () => onChange(choice.id),
    }, choice.label);
  }));
}

export function ReaderModeControl({ model, enabled, onChange }) {
  checked(model, "reader-mode", validateReaderModeViewModelV1);
  return React.createElement("label", { className: "szd-portfolio-reader-mode", "data-szd-portfolio-selected": enabled ? "true" : undefined }, [
    React.createElement("input", { type: "checkbox", key: "input", checked: enabled, "aria-label": model.label, onChange: (event) => onChange(event.target.checked) }),
    React.createElement("span", { key: "label" }, enabled ? model.enabledLabel : model.disabledLabel),
  ]);
}

/** One button. Its text is the label of the theme in use, so the host decides whether that text names the theme or what a click does. */
export function ThemeToggle({ id, className, value, labels, onChange }) {
  return React.createElement("button", {
    type: "button",
    id,
    className: names("szd-portfolio-theme-toggle", className),
    "data-szd-portfolio-theme": value,
    onClick: () => onChange(value === "dark" ? "light" : "dark"),
  }, React.createElement("span", null, labels[value]));
}
