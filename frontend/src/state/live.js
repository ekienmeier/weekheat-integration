// What the page and each room card keep while they are shown: a store, a gateway, the actions on
// them, the subscription to Weekheat's snapshot, and a timer that renders again for the time.
// The elements only start and stop it (guideline F8).

import { Gateway } from '../api/gateway.js';
import { flush } from './actions/control.js';
import { bindActions } from './actions/index.js';
import { makeContext } from './context.js';
import { Store } from './store.js';

/** How often the page or card renders again for the time (the next change, the chart's line). */
const TICK_MS = 60 * 1000;

/** A store following Weekheat's snapshot, with its actions. */
export class Live {
  /**
   * Nothing followed yet.
   * @param {import('./actions/index.js').Shell} shell what the actions ask of the element
   * @param {() => void} changed renders the element again
   */
  constructor(shell, changed) {
    this.store = new Store();
    this.gateway = new Gateway();
    this.context = makeContext(this.store, this.gateway);
    this.actions = bindActions(this.context, shell);
    this.changed = changed;
    /** @type {Promise<() => Promise<void>> | null} the running subscription */
    this.subscription = null;
    /** @type {ReturnType<typeof setInterval> | null} */
    this.timer = null;
    this.store.subscribe(changed);
  }

  /**
   * Use Home Assistant's newest object, and subscribe once there is one.
   * @param {import('../api/gateway.js').Hass} hass
   */
  start(hass) {
    this.gateway.use(hass);
    if (this.subscription) return;
    /** @param {unknown} error */
    const failed = (error) => {
      console.warn('Weekheat:', error);
      this.store.failed(error);
    };
    this.subscription = this.gateway.subscribe((snapshot) => this.store.received(snapshot), failed);
    // Refused: the element shows it, and subscribes again when it is next attached.
    this.subscription.catch(failed);
    this.timer = setInterval(this.changed, TICK_MS);
  }

  /**
   * Write what waits, end the subscription and the timers.
   * @returns {Promise<void>}
   */
  async stop() {
    flush(this.context);
    this.context.timers.cancelAll();
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    const subscription = this.subscription;
    this.subscription = null;
    if (subscription) await (await subscription)();
  }
}
