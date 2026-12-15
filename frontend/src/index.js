// The bundle's entry: defines the sidebar page's element and the room card with its editor, and
// lists the card in Home Assistant's card picker. Home Assistant loads the bundle as the page
// /weekheat and on every page (custom_components/weekheat/api/panel.py).

import { defineElement } from './elements/define.js';
import { WeekheatPanel } from './elements/panel.js';
import { WeekheatRoomCard } from './elements/room-card.js';
import { WeekheatRoomCardEditor } from './elements/room-card-editor.js';
import { languageOf, textsFor } from './i18n/text.js';
import { VERSION } from './version.js';

defineElement('weekheat-room-card', WeekheatRoomCard);
defineElement('weekheat-room-card-editor', WeekheatRoomCardEditor);
/**
 * The texts of the page's language, read when Home Assistant's card picker shows the card (the
 * bundle loads before Home Assistant sets the page's language).
 * @returns {import('./i18n/text.js').Texts}
 */
function pickerTexts() {
  return textsFor(languageOf({ language: document.documentElement.lang }));
}

if (defineElement('weekheat-panel', WeekheatPanel)) {
  const page = /** @type {{customCards?: object[]}} */ (/** @type {unknown} */ (window));
  page.customCards = page.customCards || [];
  page.customCards.push({
    type: 'weekheat-room-card',
    preview: true,
    get name() {
      return pickerTexts().card_name;
    },
    get description() {
      return pickerTexts().card_description;
    },
  });
  console.info(`%c WEEKHEAT %c ${VERSION} `, 'background:#ff8a50;color:#fff', '');
}
