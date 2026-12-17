// The styles of an editable day chart's lines and their bubble (decisions.md, round 22).

import { css } from 'lit';

/** The lines' styles, on the page (the card's chart cannot be edited). */
export const CHART_STYLES = css`
  .chart-box {
    position: relative;
  }
  .chart-box.editable {
    margin-top: 30px;
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
  }
  .chart-box.editable .chart {
    height: 160px;
  }
  .chart-box.start,
  .chart-box.start .chart-segment {
    cursor: ew-resize;
  }
  .chart-box.temp,
  .chart-box.temp .chart-segment {
    cursor: ns-resize;
  }
  .chart-lines {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }
  .chart-line {
    position: absolute;
    outline: none;
  }
  .chart-line.start {
    top: 0;
    bottom: 0;
    width: 0;
  }
  .chart-line.temp {
    height: 0;
  }
  .chart-line.hot::after,
  .chart-line.held::after,
  .chart-line:focus-visible::after {
    content: '';
    position: absolute;
    background: var(--primary-text-color);
    border-radius: 2px;
  }
  .chart-line.start::after {
    top: 0;
    bottom: 0;
    left: -1px;
    width: 2px;
  }
  .chart-line.temp::after {
    left: 0;
    right: 0;
    top: -1px;
    height: 2px;
  }
  .chart-line.start.held::after {
    top: -4px;
    bottom: -4px;
    left: -2px;
    width: 4px;
  }
  .chart-line.temp.held::after {
    top: -2px;
    height: 4px;
  }
  .chart-line.held::after,
  .chart-line:focus-visible::after {
    box-shadow: 0 0 0 2px var(--card-background-color, #fff);
  }
  .chart-bubble {
    position: absolute;
    transform: translate(-50%, -8px);
    padding: 2px 8px;
    border-radius: 12px;
    background: var(--primary-text-color);
    color: var(--card-background-color, #fff);
    font-size: 0.8em;
    font-weight: 600;
    white-space: nowrap;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.35);
  }
`;
