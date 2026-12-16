// The page's own choices kept in this browser, as Home Assistant keeps its display settings: the
// control's layout (decisions.md, round 15, point 1). Without storage (a private window, or it is
// full) the choice holds until the page is left.

/** @typedef {import('../views/control.js').Layout} Layout */

/** The key the layout is kept under. */
const LAYOUT_KEY = 'weekheat-layout';

/**
 * The layout chosen last in this browser; the dial if none was.
 * @param {Pick<Storage, 'getItem'> | undefined} [storage]
 * @returns {Layout}
 */
export function rememberedLayout(storage = globalThis.localStorage) {
  try {
    return storage?.getItem(LAYOUT_KEY) === 'sliders' ? 'sliders' : 'dial';
  } catch {
    return 'dial';
  }
}

/**
 * Keep a layout for the next visit.
 * @param {Layout} layout
 * @param {Pick<Storage, 'setItem'> | undefined} [storage]
 */
export function rememberLayout(layout, storage = globalThis.localStorage) {
  try {
    storage?.setItem(LAYOUT_KEY, layout);
  } catch {
    // Not kept: the choice still holds on this page.
  }
}
