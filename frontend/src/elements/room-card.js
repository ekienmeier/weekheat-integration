// The room card's element, `custom:weekheat-room-card`: Home Assistant's card interface
// (setConfig, hass, the editor, the sizes; guideline F8) and the wiring of the parts. Each card
// follows Weekheat's snapshot while it is on the dashboard.

import { LitElement, html } from 'lit';
import { navigate } from '../api/navigate.js';
import { cardConfig } from '../config.js';
import { Live } from '../state/live.js';
import { viewModel } from '../state/view-model.js';
import { BASE_STYLES } from '../views/base-styles.js';
import { cardView } from '../views/card.js';
import { CARD_STYLES } from '../views/card-styles.js';
import { CONTROL_STYLES } from '../views/control-styles.js';
import { PLAN_STYLES } from '../views/plan-styles.js';
import { SLIDER_STYLES } from '../views/slider-styles.js';

/** @typedef {import('../api/gateway.js').Hass} Hass */

/**
 * What of Home Assistant's object the card shows: language, number and time formats, time zone.
 * @param {Hass | undefined} hass
 * @returns {string}
 */
function shownOf(hass) {
  return JSON.stringify([hass?.locale, hass?.language, hass?.config.time_zone]);
}

/** A Weekheat room on a dashboard. */
export class WeekheatRoomCard extends LitElement {
  static styles = [BASE_STYLES, CARD_STYLES, CONTROL_STYLES, PLAN_STYLES, SLIDER_STYLES];

  static properties = { config: { state: true } };

  /** A card without options or Home Assistant yet. */
  constructor() {
    super();
    /** @type {import('../config.js').CardConfig} the card's options */
    this.config = cardConfig({});
    /** @type {Hass | undefined} Home Assistant's newest object */
    this.current = undefined;
    this.live = new Live({ reload: () => location.reload(), navigate }, () => this.requestUpdate());
  }

  /**
   * Home Assistant's object, given on every state change: used at once, but the card renders
   * again only when something it shows changed (F8: `set hass` stays cheap).
   * @param {Hass} hass
   */
  set hass(hass) {
    const changed = shownOf(hass) !== shownOf(this.current);
    this.current = hass;
    if (this.isConnected) this.live.start(hass);
    if (changed) this.requestUpdate();
  }

  /**
   * Home Assistant's object.
   * @returns {Hass | undefined}
   */
  get hass() {
    return this.current;
  }

  /**
   * The card's options; throws when they are invalid.
   * @param {Record<string, unknown>} config
   */
  setConfig(config) {
    this.config = cardConfig(config);
  }

  /** On the dashboard: subscribe. */
  connectedCallback() {
    super.connectedCallback();
    if (this.current) this.live.start(this.current);
  }

  /** Off the dashboard: end the subscription and the timers. */
  disconnectedCallback() {
    super.disconnectedCallback();
    // Not awaited: the element is gone; a failed unsubscribe only logs in Home Assistant.
    this.live.stop().catch((error) => console.warn('Weekheat:', error));
  }

  /**
   * The card's height in rows of 50 px (masonry dashboards).
   * @returns {number}
   */
  getCardSize() {
    return this.config.layout === 'sliders' ? 7 : 9;
  }

  /**
   * The card's size in a sections dashboard: half a section's width at least.
   * @returns {{columns: number, min_columns: number}}
   */
  getGridOptions() {
    return { columns: 12, min_columns: 6 };
  }

  /**
   * The card editor.
   * @returns {HTMLElement}
   */
  static getConfigElement() {
    return document.createElement('weekheat-room-card-editor');
  }

  /**
   * The options of a new card: the room is picked in the editor.
   * @returns {Record<string, string>}
   */
  static getStubConfig() {
    return { room: '', layout: 'dial' };
  }

  /**
   * The card.
   * @returns {unknown}
   */
  render() {
    if (!this.current) return html`<ha-card></ha-card>`;
    const sources = { state: this.live.store.state, hass: this.current, now: new Date() };
    const model = viewModel(sources, this.live.actions);
    return html`<ha-card><div class="card">${cardView(model, this.config)}</div></ha-card>`;
  }
}
