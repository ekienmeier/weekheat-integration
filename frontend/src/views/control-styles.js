// The styles of an opened room: the thermostat chooser, the dial, the thermostat list and the
// switches. Taken from weekheat-card's controls (F11: theme variables, colours only as fallbacks).

import { css } from 'lit';

/** The opened room's styles. */
export const CONTROL_STYLES = css`
  .control {
    padding: 4px 0 6px;
  }
  .thermostats {
    display: flex;
    gap: 6px;
    margin: 10px 0 0;
  }
  .thermostats button {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    min-height: 40px;
    border: 1px solid var(--divider-color, #e0e0e0);
    background: none;
    color: inherit;
    font: inherit;
    border-radius: 20px;
    font-size: 0.92em;
    cursor: pointer;
    padding: 4px 6px;
  }
  .thermostats button.on {
    border: 2px solid var(--primary-color);
    font-weight: 500;
    background: color-mix(in srgb, var(--primary-color) 14%, transparent);
  }
  .thermostats .name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    min-width: 0;
  }
  .thermostats .name + span {
    flex: none;
  }
  .dial-box {
    position: relative;
    max-width: 280px;
    margin: 4px auto 0;
  }
  .dial-box svg {
    display: block;
    width: 100%;
    height: auto;
    touch-action: none;
    cursor: pointer;
    outline: none;
    user-select: none;
    -webkit-user-select: none;
  }
  .dial-box.disabled svg {
    cursor: default;
    opacity: 0.6;
  }
  .dial-box svg:focus-visible .dial-handle {
    stroke-width: 5;
  }
  .dial-buttons {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 2%;
    display: flex;
    justify-content: space-between;
    padding: 0 4%;
    pointer-events: none;
  }
  .round {
    pointer-events: auto;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    border: 1px solid var(--divider-color, #e0e0e0);
    background: var(--card-background-color, #fff);
    color: var(--primary-text-color);
    font-size: 1.3em;
    cursor: pointer;
  }
  .round[disabled] {
    opacity: 0.35;
    cursor: default;
  }
  .dial-track {
    fill: none;
    stroke: var(--secondary-background-color, #e5e5e5);
    stroke-width: 12;
    stroke-linecap: round;
  }
  .dial-fill {
    fill: none;
    stroke: var(--wh-heat);
    stroke-width: 12;
  }
  .dial-handle {
    fill: var(--card-background-color, #fff);
    stroke: var(--wh-heat);
    stroke-width: 4;
  }
  .dial-fill.off,
  .dial-handle.off {
    stroke: var(--wh-off);
  }
  .dial-room {
    stroke: var(--primary-text-color);
    stroke-width: 3;
    stroke-linecap: round;
  }
  .dial-plan {
    fill: var(--wh-manual);
  }
  .dial-box text {
    text-anchor: middle;
    fill: var(--primary-text-color);
    font-family: inherit;
  }
  .dial-status {
    font-size: 11px;
  }
  .dial-box .dim,
  .dial-box .dial-small {
    fill: var(--secondary-text-color);
  }
  .dial-box .heat {
    fill: var(--wh-heat);
  }
  .dial-box .manual {
    fill: var(--wh-manual);
  }
  .dial-box .window {
    fill: var(--wh-cool);
  }
  .dial-box .ok {
    fill: var(--wh-free);
  }
  .dial-box .bad {
    fill: var(--wh-bad);
  }
  .dial-value {
    font-size: 46px;
    font-weight: 300;
  }
  .dial-value.off {
    font-size: 34px;
  }
  .dial-value.mixed {
    font-size: 30px;
  }
  .dial-unit {
    font-size: 15px;
  }
  .dial-small {
    font-size: 10.5px;
  }
  .thermostat {
    display: flex;
    justify-content: space-between;
    gap: 8px;
    font-size: 0.9em;
    padding: 1px 0;
  }
  .switches {
    display: flex;
    gap: 10px;
    margin-top: 16px;
  }
  .grow {
    flex: 1;
  }
  .tile {
    --wh-tile: var(--disabled-text-color, #8a8a8a);
    flex: 1 1 0;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px 12px 8px 8px;
    border-radius: 14px;
    border: 1px solid var(--divider-color, #e0e0e0);
    background: none;
    color: var(--primary-text-color);
    font: inherit;
    text-align: left;
    cursor: pointer;
  }
  .tile.heat.on {
    --wh-tile: var(--wh-heat);
  }
  .tile.plan.on {
    --wh-tile: var(--primary-color);
  }
  .tile.on {
    background: color-mix(in srgb, var(--wh-tile) 10%, transparent);
    border-color: color-mix(in srgb, var(--wh-tile) 45%, transparent);
  }
  .tile:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: 2px;
  }
  .tile-icon {
    flex: none;
    width: 36px;
    height: 36px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    color: var(--wh-tile);
    background: color-mix(in srgb, var(--wh-tile) 22%, transparent);
  }
  .tile-text {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }
  .tile-name {
    font-weight: 500;
    font-size: 0.92em;
  }
  .tile-state {
    font-size: 0.8em;
    color: var(--secondary-text-color);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .back-row {
    display: flex;
    justify-content: center;
    margin-top: 14px;
  }
  .back-chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 5px 14px 5px 10px;
    border-radius: 16px;
    border: 1px solid color-mix(in srgb, var(--wh-manual) 55%, transparent);
    background: color-mix(in srgb, var(--wh-manual) 12%, transparent);
    color: var(--primary-text-color);
    font: inherit;
    font-size: 0.9em;
    cursor: pointer;
  }
  .back-chip ha-icon {
    --mdc-icon-size: 18px;
    color: var(--wh-manual);
  }
  .back-chip:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: 2px;
  }
  .ask {
    margin: 8px 0 0;
    color: var(--wh-bad);
    font-size: 0.92em;
  }
`;
