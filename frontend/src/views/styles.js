// The page's styles: Home Assistant's theme variables, fixed colours only as fallbacks (F11).

import { css } from 'lit';
import { CONTROL_STYLES } from './control-styles.js';
import { PLAN_STYLES } from './plan-styles.js';

/** The page's own styles. */
const PAGE_STYLES = css`
  :host {
    display: block;
    min-height: 100%;
    background: var(--primary-background-color);
    color: var(--primary-text-color);
    font-family: var(--ha-font-family-body, Roboto, sans-serif);
    --wh-free: var(--success-color, #43a047);
    --wh-manual: var(--warning-color, #ffa000);
    --wh-bad: var(--error-color, #db4437);
    --wh-heat: var(--state-climate-heat-color, #ff8a50);
    --wh-off: var(--state-climate-off-color, #8a8a8a);
  }
  header {
    display: flex;
    align-items: center;
    gap: 8px;
    height: var(--header-height, 56px);
    padding: 0 16px;
    background: var(--app-header-background-color, var(--primary-color));
    color: var(--app-header-text-color, var(--text-primary-color, #fff));
  }
  h1 {
    margin: 0;
    font-size: 1.25rem;
    font-weight: 400;
  }
  main {
    max-width: 720px;
    margin: 0 auto;
    padding: 8px 16px 32px;
  }
  h2 {
    font-size: 1.05rem;
    font-weight: 500;
    margin: 20px 0 8px;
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
  .rooms,
  .days {
    background: var(--card-background-color, #fff);
    border-radius: var(--ha-card-border-radius, 12px);
    border: 1px solid var(--divider-color, #e0e0e0);
  }
  .section-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;
  }
  .arrange-row {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .room-button {
    display: block;
    width: 100%;
    border: 0;
    padding: 0;
    background: none;
    color: inherit;
    font: inherit;
    text-align: start;
    cursor: pointer;
  }
  .state.heat {
    color: var(--wh-heat);
  }
  .message {
    background: color-mix(in srgb, var(--wh-bad) 18%, transparent);
  }
  .room,
  .day {
    padding: 10px 14px;
    border-bottom: 1px solid var(--divider-color, #e0e0e0);
  }
  .room:last-child,
  .day:last-child {
    border-bottom: 0;
  }
  .room-head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 8px;
  }
  .temps {
    display: flex;
    gap: 12px;
  }
  .setpoint {
    color: var(--wh-heat);
    font-weight: 500;
  }
  .room-lines {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 12px;
    margin-top: 4px;
    font-size: 0.92em;
  }
  .state.manual,
  .state.window {
    color: var(--wh-manual);
  }
  .state.bad {
    color: var(--wh-bad);
  }
  .day-button {
    width: 100%;
    border: 0;
    padding: 0;
    background: none;
    color: inherit;
    font: inherit;
    text-align: start;
    cursor: pointer;
    display: grid;
    grid-template-columns: 5.5em 4em 1fr;
    gap: 2px 8px;
    align-items: baseline;
  }
  .day-name {
    font-weight: 500;
  }
  .day.free .day-type {
    color: var(--wh-free);
  }
  .day-type.exception::after {
    content: ' ✎';
    color: var(--wh-manual);
  }
  .day-reason {
    grid-column: 3;
    font-size: 0.9em;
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

/** The page's styles, an opened room's views included. */
export const STYLES = [PAGE_STYLES, CONTROL_STYLES, PLAN_STYLES];
