// Going to another page of Home Assistant the way its own frontend does: a new history entry and
// the event its router listens to (documented for custom cards).

/**
 * Go to a path of Home Assistant's frontend, e.g. "/weekheat?room=…".
 * @param {string} path
 */
export function navigate(path) {
  history.pushState(null, '', path);
  window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } }));
}
