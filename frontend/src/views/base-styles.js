// The styles the page and the room card share: Home Assistant's theme variables (fixed colours
// only as fallbacks, F11), the status colours, notices and buttons.

import { css } from 'lit';

/** The shared styles. */
export const BASE_STYLES = css`
  :host {
    color: var(--primary-text-color);
    font-family: var(--ha-font-family-body, Roboto, sans-serif);
    --wh-free: var(--success-color, #43a047);
    --wh-manual: var(--warning-color, #ffa000);
    --wh-bad: var(--error-color, #db4437);
    --wh-heat: var(--state-climate-heat-color, #ff8a50);
    --wh-off: var(--state-climate-off-color, #8a8a8a);
    --wh-cool: var(--state-climate-cool-color, #2b9af9);
  }
  h3 {
    font-size: 1rem;
    font-weight: 500;
    margin: 0;
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .state.heat {
    color: var(--wh-heat);
  }
  .notice.message {
    background: color-mix(in srgb, var(--wh-bad) 18%, transparent);
  }
  .setpoint {
    color: var(--wh-heat);
    font-weight: 500;
  }
  .state.manual {
    color: var(--wh-manual);
  }
  .state.window {
    color: var(--wh-cool);
  }
  .state.ok {
    color: var(--wh-free);
  }
  .state.dim {
    color: var(--secondary-text-color);
  }
  .state-icon {
    display: inline-flex;
    align-items: center;
    --mdc-icon-size: 18px;
  }
  .state.bad {
    color: var(--wh-bad);
  }
  .dim,
  .note {
    color: var(--secondary-text-color);
  }
  .notice {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin: 12px 0;
    padding: 10px 14px;
    border-radius: 8px;
    background: color-mix(in srgb, var(--wh-manual) 20%, transparent);
  }
  .btn {
    border: 0;
    border-radius: 16px;
    padding: 8px 14px;
    min-height: 36px;
    font: inherit;
    cursor: pointer;
    background: var(--primary-color);
    color: var(--text-primary-color, #fff);
  }
  :where(button):focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: 2px;
  }
`;
