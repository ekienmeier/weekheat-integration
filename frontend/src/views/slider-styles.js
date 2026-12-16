// The slider's styles (the room card's sliders layout), from weekheat-card's controls.

import { css } from 'lit';

/** The slider's styles. */
export const SLIDER_STYLES = css`
  .slider {
    margin: 10px 0 4px;
    outline: none;
    user-select: none;
    -webkit-user-select: none;
  }
  .slider.framed {
    border: 1px solid var(--divider-color, #e0e0e0);
    border-radius: 8px;
    padding: 8px 10px 4px;
  }
  .slider.disabled {
    opacity: 0.6;
  }
  .slider:focus-visible .slider-knob {
    box-shadow: 0 0 0 4px color-mix(in srgb, var(--primary-color) 35%, transparent);
  }
  .slider-name {
    font-size: 0.9em;
    font-weight: 500;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .slider-top {
    display: flex;
    align-items: baseline;
    gap: 10px;
    flex-wrap: wrap;
  }
  .slider-value {
    font-size: 2.1em;
    font-weight: 300;
  }
  .slider-status {
    font-size: 0.9em;
    color: var(--secondary-text-color);
  }
  .slider-status.heat {
    color: var(--wh-heat);
  }
  .slider-status.manual {
    color: var(--wh-manual);
  }
  .slider-status.window {
    color: var(--wh-cool);
  }
  .slider-status.ok {
    color: var(--wh-free);
  }
  .slider-status.bad {
    color: var(--wh-bad);
  }
  .slider-row {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .slider-bar {
    position: relative;
    flex: 1;
    height: 36px;
    margin: 2px 12px 0;
    cursor: pointer;
    touch-action: pan-y;
  }
  .slider.disabled .slider-bar {
    cursor: default;
  }
  .slider-track,
  .slider-fill {
    position: absolute;
    left: 0;
    top: 14px;
    height: 8px;
    border-radius: 4px;
  }
  .slider-track {
    right: 0;
    background: var(--secondary-background-color, #e5e5e5);
  }
  .slider-fill {
    background: var(--wh-heat);
  }
  .slider-fill.off {
    background: var(--wh-off);
  }
  .slider-room {
    position: absolute;
    top: 7px;
    width: 3px;
    height: 22px;
    margin-left: -1.5px;
    border-radius: 2px;
    background: var(--primary-text-color);
  }
  .slider-plan {
    position: absolute;
    top: 27px;
    width: 6px;
    height: 6px;
    margin-left: -3px;
    border-radius: 50%;
    background: var(--wh-manual);
  }
  .slider-knob {
    position: absolute;
    top: 6px;
    width: 24px;
    height: 24px;
    margin-left: -12px;
    border-radius: 50%;
    box-sizing: border-box;
    background: var(--card-background-color, #fff);
    border: 4px solid var(--wh-heat);
  }
  .slider-knob.off {
    border-color: var(--wh-off);
  }
  .slider-scale {
    display: flex;
    justify-content: space-between;
    font-size: 0.72em;
    color: var(--secondary-text-color);
    margin: 0 52px;
  }
`;
