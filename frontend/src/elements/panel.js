// The sidebar page's element: Home Assistant's interface (hass, narrow, route, panel) and the
// wiring of the parts (guideline F8). It holds no logic and builds no markup of its own besides
// Home Assistant's menu button.

import { LitElement, html, nothing } from 'lit';
import { Gateway } from '../api/gateway.js';
import { Store } from '../state/store.js';
import { viewModel } from '../state/view-model.js';
import { pageView } from '../views/page.js';
import { STYLES } from '../views/styles.js';

/** How often the page renders again for the time (today, the next change), in ms. */
const TICK_MS = 60 * 1000;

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
    this.store = new Store();
    this.gateway = new Gateway();
    /** @type {Promise<() => Promise<void>> | null} the running subscription */
    this.subscription = null;
    /** @type {ReturnType<typeof setInterval> | null} */
    this.timer = null;
    this.store.subscribe(() => this.requestUpdate());
  }

  /**
   * Home Assistant's object changed: use it, and subscribe once there is one.
   * @param {Map<string, unknown>} changed
   */
  willUpdate(changed) {
    if (changed.has('hass')) this.start();
  }

  /** On the page: subscribe and tick. */
  connectedCallback() {
    super.connectedCallback();
    this.start();
  }

  /** Off the page: end the subscription and the timer. */
  disconnectedCallback() {
    super.disconnectedCallback();
    this.stop();
  }

  /** Subscribe and start the timer, once on the page and given Home Assistant. */
  start() {
    if (this.hass) this.gateway.use(this.hass);
    if (!this.isConnected || !this.hass || this.subscription) return;
    /** @param {unknown} error */
    const failed = (error) => {
      console.warn('Weekheat:', error);
      this.store.failed(error);
    };
    this.subscription = this.gateway.subscribe((snapshot) => this.store.received(snapshot), failed);
    // Refused: the page shows it, and subscribes again when it is next attached.
    this.subscription.catch(failed);
    this.timer = setInterval(() => this.requestUpdate(), TICK_MS);
  }

  /** End the subscription and the timer. */
  async stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    const subscription = this.subscription;
    this.subscription = null;
    if (subscription) await (await subscription)();
  }

  /**
   * The page.
   * @returns {unknown}
   */
  render() {
    if (!this.hass) return nothing;
    const sources = { state: this.store.state, hass: this.hass, now: new Date() };
    const model = viewModel(sources, { reload: () => location.reload() });
    const menu = this.narrow
      ? html`<ha-menu-button .hass=${this.hass} .narrow=${this.narrow}></ha-menu-button>`
      : nothing;
    return pageView(model, menu);
  }
}
