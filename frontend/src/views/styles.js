// The page's styles: its header, sections, rooms and days, with the shared ones and an opened
// room's.

import { css } from 'lit';
import { BASE_STYLES } from './base-styles.js';
import { CHART_STYLES } from './chart-styles.js';
import { CONTROL_STYLES } from './control-styles.js';
import { PLAN_STYLES } from './plan-styles.js';
import { SLIDER_STYLES } from './slider-styles.js';

/** The page's own styles. */
const PAGE_STYLES = css`
  :host {
    display: block;
    min-height: 100%;
    background: var(--primary-background-color);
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
  .rooms,
  .days,
  .home-week {
    background: var(--card-background-color, #fff);
    border-radius: var(--ha-card-border-radius, 12px);
    border: 1px solid var(--divider-color, #e0e0e0);
  }
  .home-week {
    list-style: none;
    margin: 0;
    padding: 4px 16px;
  }
  .home-week li {
    display: flex;
    gap: 12px;
    padding: 6px 0;
  }
  .type-name {
    font-weight: 500;
    min-width: 8em;
  }
  .room-days {
    list-style: none;
    margin: 0 0 8px;
    padding: 0;
  }
  .room-days li {
    display: grid;
    grid-template-columns: 1fr 1fr 1.2fr;
    gap: 8px;
    padding: 3px 0;
    align-items: baseline;
  }
  .pager {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 8px;
  }
  dl.settings {
    display: grid;
    grid-template-columns: max-content 1fr;
    gap: 4px 16px;
    margin: 8px 0 12px;
  }
  dl.settings dt {
    color: var(--secondary-text-color);
  }
  dl.settings dd {
    margin: 0;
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
  .room-lines {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 12px;
    margin-top: 4px;
    font-size: 0.92em;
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
  .day.special .day-reason {
    color: var(--primary-color);
  }
  .day-type.exception::after {
    content: ' ✎';
    color: var(--wh-manual);
  }
  .day-reason {
    grid-column: 3;
    font-size: 0.9em;
  }
`;

/** The page's styles, an opened room's views included. */
export const STYLES = [
  BASE_STYLES,
  PAGE_STYLES,
  CONTROL_STYLES,
  SLIDER_STYLES,
  PLAN_STYLES,
  CHART_STYLES,
];
