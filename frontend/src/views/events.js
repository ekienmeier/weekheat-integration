// Event handlers of form fields that pass on only what the field holds.

/**
 * A handler that passes on an input's or a select's value.
 * @param {(value: string) => void} use
 * @returns {(event: Event) => void}
 */
export function onValue(use) {
  return (event) => use(/** @type {HTMLInputElement} */ (event.target).value);
}

/**
 * A handler that passes on whether a checkbox is checked.
 * @param {(checked: boolean) => void} use
 * @returns {(event: Event) => void}
 */
export function onChecked(use) {
  return (event) => use(/** @type {HTMLInputElement} */ (event.target).checked);
}
