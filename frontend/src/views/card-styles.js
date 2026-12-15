// The room card's own styles: its frame (Home Assistant's ha-card), head and foot.

import { css } from 'lit';

/** The room card's own styles. */
export const CARD_STYLES = css`
  :host {
    display: block;
  }
  ha-card {
    display: block;
    height: 100%;
  }
  .card {
    padding: 12px 16px 8px;
  }
  .card-head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 8px;
  }
  h2 {
    margin: 0;
    font-size: 1.1rem;
    font-weight: 500;
  }
  .room-lines {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 12px;
    margin-top: 2px;
    font-size: 0.92em;
  }
  .card-today {
    margin-top: 12px;
  }
  .card-foot {
    display: flex;
    justify-content: flex-end;
  }
  .field select {
    width: 100%;
  }
`;
