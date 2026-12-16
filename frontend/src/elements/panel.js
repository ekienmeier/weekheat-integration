// The sidebar page's element: Home Assistant's interface (hass, narrow, route, panel) and the
// wiring of the parts (guideline F8). It holds no logic and builds no markup of its own besides
// Home Assistant's menu button.

import { LitElement, html, nothing } from 'lit';
import { showRoom } from '../state/actions/rooms.js';
import { Live } from '../state/live.js';
import { viewModel } from '../state/view-model.js';
import { pageView } from '../views/page.js';
import { STYLES } from '../views/styles.js';
import { navigate } from '../api/navigate.js';
import { rememberedLayout, rememberLayout } from '../api/remembered.js';

/** The page /weekheat. */
export class WeekheatPanel extends LitElement {
  static styles = STYLES;

  static properties = {
    hass: { attribute: false },
    narrow: { type: Boolean },
    route: { attribute: false },
    panel: { attribute: false },
  };

  /** A page with nothing received yet; it renders again whenever its store changes. */
  constructor() {
    super();
    /** @type {import('../api/gateway.js').Hass | undefined} Home Assistant's object */
    this.hass = undefined;
    /** Whether the screen is narrow (Home Assistant then hides the sidebar). */
    this.narrow = false;
    /** @type {unknown} Home Assistant's route of the page; unused */
    this.route = undefined;
    /** @type {unknown} Home Assistant's panel configuration; unused */
    this.panel = undefined;
    const shell = { reload: () => location.reload(), navigate, rememberLayout };
    this.live = new Live(shell, () => this.requestUpdate());
    this.live.store.updateUi({ layout: rememberedLayout() });
  }

  /**
   * Home Assistant's object changed: use it, and subscribe once there is one.
   * @param {Map<string, unknown>} changed
   */
  willUpdate(changed) {
    if (changed.has('hass')) this.start();
  }

  /** On the page: subscribe and tick; a room card's link opens its room's plans. */
  connectedCallback() {
    super.connectedCallback();
    const room = new URLSearchParams(location.search).get('room');
    if (room) showRoom(this.live.context, room, 'plan');
    this.start();
  }

  /** Off the page: end the subscription and the timer. */
  disconnectedCallback() {
    super.disconnectedCallback();
    // Not awaited: the element is gone; a failed unsubscribe only logs in Home Assistant.
    this.live.stop().catch((error) => console.warn('Weekheat:', error));
  }

  /** Subscribe once on the page and given Home Assistant. */
  start() {
    if (this.isConnected && this.hass) this.live.start(this.hass);
  }

  /**
   * The page.
   * @returns {unknown}
   */
  render() {
    if (!this.hass) return nothing;
    const sources = { state: this.live.store.state, hass: this.hass, now: new Date() };
    const model = viewModel(sources, this.live.actions);
    const menu = this.narrow
      ? html`<ha-menu-button .hass=${this.hass} .narrow=${this.narrow}></ha-menu-button>`
      : nothing;
    return pageView(model, menu);
  }
}
