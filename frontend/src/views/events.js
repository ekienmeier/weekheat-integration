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

/**
 * A click handler that gives its button the focus back after the page rendered again: a keyed
 * row the page moves loses the focus when the browser re-inserts it.
 * @param {() => void} use
 * @returns {(event: Event) => void}
 */
export function keepingFocus(use) {
  return (event) => {
    const button = /** @type {HTMLElement} */ (event.currentTarget);
    use();
    requestAnimationFrame(() => button.focus());
  };
}
