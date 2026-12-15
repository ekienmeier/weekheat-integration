// Defining Weekheat's elements (guideline F6). The bundle is loaded twice, as the sidebar page and
// on every dashboard, so a tag that is already defined is left alone.

/**
 * Define an element unless its tag already is.
 * @param {string} tag starts with "weekheat-"
 * @param {CustomElementConstructor} element
 * @returns {boolean} whether it was defined now
 */
export function defineElement(tag, element) {
  if (!tag.startsWith('weekheat-')) throw new Error(`Weekheat's tags start with weekheat-: ${tag}`);
  if (customElements.get(tag)) return false;
  customElements.define(tag, element);
  return true;
}
