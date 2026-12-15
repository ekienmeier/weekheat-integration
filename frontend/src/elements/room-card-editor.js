// The room card's editor, `weekheat-room-card-editor`: the room (from Weekheat's rooms, in their
// order) and the layout. Home Assistant shows it in the card dialog and saves what it reports
// with the `config-changed` event.

import { LitElement, html } from 'lit';
import { navigate } from '../api/navigate.js';
import { cardConfig } from '../config.js';
import { Live } from '../state/live.js';
import { viewModel } from '../state/view-model.js';
import { BASE_STYLES } from '../views/base-styles.js';
import { CARD_STYLES } from '../views/card-styles.js';
import { editorView } from '../views/card-editor.js';
import { PLAN_STYLES } from '../views/plan-styles.js';

/** @typedef {import('../api/gateway.js').Hass} Hass */

/** The room card's options, edited. */
export class WeekheatRoomCardEditor extends LitElement {
  static styles = [BASE_STYLES, CARD_STYLES, PLAN_STYLES];

  static properties = { hass: { attribute: false }, config: { state: true } };

  /** An editor without options yet. */
  constructor() {
    super();
    /** @type {Hass | undefined} Home Assistant's object */
    this.hass = undefined;
    /** @type {import('../config.js').CardConfig} the options being edited */
    this.config = cardConfig({});
    this.live = new Live({ reload: () => location.reload(), navigate }, () => this.requestUpdate());
  }

  /**
   * The options Home Assistant edits.
   * @param {Record<string, unknown>} config
   */
  setConfig(config) {
    this.config = cardConfig(config);
  }

  /**
   * Home Assistant's object changed: follow Weekheat's rooms once there is one.
   * @param {Map<string, unknown>} changed
   */
  willUpdate(changed) {
    if (changed.has('hass') && this.hass && this.isConnected) this.live.start(this.hass);
  }

  /** Off the dialog: end the subscription. */
  disconnectedCallback() {
    super.disconnectedCallback();
    // Not awaited: the element is gone; a failed unsubscribe only logs in Home Assistant.
    this.live.stop().catch((error) => console.warn('Weekheat:', error));
  }

  /**
   * Report changed options to Home Assistant.
   * @param {Record<string, string>} change
   */
  change(change) {
    this.config = cardConfig({ ...this.config, ...change });
    const detail = { config: this.config };
    this.dispatchEvent(
      new CustomEvent('config-changed', { detail, bubbles: true, composed: true }),
    );
  }

  /**
   * The editor.
   * @returns {unknown}
   */
  render() {
    if (!this.hass) return html``;
    const sources = { state: this.live.store.state, hass: this.hass, now: new Date() };
    const model = viewModel(sources, this.live.actions);
    return editorView(model, this.config, (change) => this.change(change));
  }
}
