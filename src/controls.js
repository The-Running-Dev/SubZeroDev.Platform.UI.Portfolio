import React from "react";
import { checked, validateReaderModeViewModelV1, validateTextSizeViewModelV1 } from "./validation.js";

export function TextSizeControl({ model, value, onChange }) {
  checked(model, "text-size", validateTextSizeViewModelV1);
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
