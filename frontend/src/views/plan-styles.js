// The styles of an opened room's tabs and of the Plan and Week views: the plan buttons, the day
// chart, the period list and editor, the week, the forms and the save bar. From the card.

import { css } from 'lit';

/** The Plan and Week views' styles. */
export const PLAN_STYLES = css`
  .tabs,
  .picks {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 10px 0 6px;
  }
  .tabs {
    align-items: center;
  }
  .tab-group {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .layout-switch {
    display: flex;
    margin-left: auto;
    border: 1px solid var(--divider-color, #e0e0e0);
    border-radius: 16px;
    overflow: hidden;
  }
  .tabs .layout-switch button {
    display: flex;
    border: none;
    border-radius: 0;
    padding: 5px 10px;
    color: var(--secondary-text-color);
  }
  .tabs .layout-switch button.on {
    color: var(--primary-color);
  }
  .layout-switch svg {
    width: 20px;
    height: 20px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.2;
    stroke-linecap: round;
  }
  .layout-switch .knob {
    fill: currentColor;
  }
  .tabs button,
  .pick {
    border: 1px solid var(--divider-color, #e0e0e0);
    background: none;
    color: var(--primary-text-color);
    font: inherit;
    font-size: 0.9em;
    border-radius: 16px;
    padding: 6px 12px;
    min-height: 32px;
    cursor: pointer;
  }
  .tabs button.on,
  .pick.on {
    border-color: var(--primary-color);
    background: color-mix(in srgb, var(--primary-color) 15%, transparent);
  }
  .chart {
    position: relative;
    height: 88px;
    border-radius: 8px;
    overflow: hidden;
    background: var(--secondary-background-color, #f0f0f0);
  }
  .chart-segment {
    position: absolute;
    top: 0;
    bottom: 0;
    display: flex;
    align-items: flex-end;
    box-sizing: border-box;
    border: 0;
    border-right: 1px solid var(--card-background-color, #fff);
    background: none;
    padding: 0;
  }
  button.chart-segment {
    cursor: pointer;
  }
  .chart-segment.on {
    box-shadow: inset 0 0 0 2px var(--primary-text-color);
  }
  .chart-bar {
    width: 100%;
    display: flex;
    justify-content: center;
    align-items: flex-start;
    font-size: 0.72em;
    color: #fff;
    padding-top: 3px;
    box-sizing: border-box;
    overflow: hidden;
  }
  .chart-segment.off .chart-bar {
    background: repeating-linear-gradient(
      135deg,
      var(--wh-off) 0 4px,
      color-mix(in srgb, var(--wh-off) 75%, #000) 4px 8px
    );
  }
  .chart-now {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 2px;
    background: var(--primary-text-color);
  }
  .chart-ticks {
    display: flex;
    justify-content: space-between;
    font-size: 0.68em;
    color: var(--secondary-text-color);
  }
  .period-list {
    margin-top: 6px;
  }
  .period-row {
    display: flex;
    width: 100%;
    padding: 9px 4px;
    border: 0;
    border-bottom: 1px solid var(--divider-color, #e0e0e0);
    background: none;
    color: inherit;
    font: inherit;
    text-align: start;
  }
  button.period-row {
    cursor: pointer;
  }
  .period-edit {
    display: grid;
    grid-template-columns: minmax(6.5em, 8em) auto auto auto auto;
    gap: 8px;
    align-items: center;
    padding: 6px 4px;
    border-bottom: 1px solid var(--divider-color, #e0e0e0);
    background: color-mix(in srgb, var(--primary-color) 6%, transparent);
  }
  .temperature-step {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .temperature-step span {
    min-width: 4em;
    text-align: center;
  }
  .round[aria-disabled='true'] {
    opacity: 0.35;
    cursor: default;
  }
  .round.small {
    width: 32px;
    height: 32px;
    font-size: 1.1em;
  }
  /* Two columns, one on a narrow screen; labels of one width, so the fields line up (round 24). */
  .week,
  .week-types {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(max(260px, calc(50% - 7px)), 1fr));
    gap: 6px 14px;
    margin: 8px 0;
  }
  .week-day,
  .week-row {
    display: grid;
    grid-template-columns: 6.2em minmax(0, 1fr);
    align-items: center;
    gap: 6px;
  }
  .week-day select,
  .week-row select {
    width: 100%;
    min-width: 0;
  }
  .week-day.own span {
    font-weight: 600;
    color: var(--primary-color);
  }
  .small-head {
    font-size: 0.95em;
    font-weight: 500;
    margin: 12px 0 2px;
  }
  .type-row {
    display: flex;
    gap: 8px;
    align-items: center;
    margin: 4px 0;
  }
  .type-row input,
  .keyword-add input {
    font: inherit;
    padding: 4px 8px;
    border: 1px solid var(--divider-color, #e0e0e0);
    border-radius: 6px;
    background: var(--card-background-color, #fff);
    color: var(--primary-text-color);
  }
  .keywords {
    margin: 10px 0 4px;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
    margin-top: 4px;
  }
  .chip {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    border-radius: 14px;
    padding: 3px 4px 3px 10px;
    background: color-mix(in srgb, var(--primary-color) 15%, transparent);
    font-size: 0.9em;
  }
  .chip-remove {
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    cursor: pointer;
    min-width: 24px;
    min-height: 24px;
    border-radius: 12px;
  }
  .keyword-add {
    display: inline-flex;
    gap: 4px;
    align-items: center;
  }
  .keyword-add input {
    width: 10em;
  }
  .actions {
    display: flex;
    gap: 6px;
    align-items: center;
    margin-top: 8px;
    flex-wrap: wrap;
  }
  .panel {
    border: 1px solid var(--divider-color, #e0e0e0);
    border-radius: 8px;
    padding: 8px;
    margin: 8px 0;
  }
  .field {
    display: flex;
    flex-direction: column;
    gap: 2px;
    margin: 6px 0;
    font-size: 0.9em;
    color: var(--secondary-text-color);
  }
  .check {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 0.92em;
  }
  input,
  select {
    font: inherit;
    color: var(--primary-text-color);
    background: var(--card-background-color, #fff);
    border: 1px solid var(--divider-color, #e0e0e0);
    border-radius: 6px;
    padding: 4px 6px;
    min-height: 32px;
    min-width: 0;
    box-sizing: border-box;
  }
  input[type='checkbox'] {
    min-height: 0;
  }
  .link {
    border: 0;
    background: none;
    color: var(--primary-color);
    font: inherit;
    font-size: 0.9em;
    min-height: 32px;
    cursor: pointer;
  }
  .link.asking {
    color: var(--wh-bad);
    font-weight: 500;
  }
  .btn.flat {
    background: none;
    color: var(--primary-color);
  }
  .btn[disabled] {
    opacity: 0.45;
    cursor: default;
  }
  .error {
    color: var(--wh-bad);
    font-size: 0.88em;
    margin: 8px 0 0;
  }
  .small {
    font-size: 0.85em;
  }
  .save-bar {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-top: 8px;
    padding: 6px 8px;
    border-radius: 10px;
    background: color-mix(in srgb, var(--wh-manual) 14%, transparent);
    font-size: 0.9em;
  }
  @media (max-width: 480px) {
    .period-edit {
      grid-template-columns: 1fr auto;
    }
  }
`;
