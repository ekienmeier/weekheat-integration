// The bundle's entry: defines the sidebar page's element. Home Assistant loads the bundle as the
// page /weekheat and on every page (custom_components/weekheat/api/panel.py).

import { defineElement } from './elements/define.js';
import { WeekheatPanel } from './elements/panel.js';
import { VERSION } from './version.js';

if (defineElement('weekheat-panel', WeekheatPanel))
  console.info(`%c WEEKHEAT %c ${VERSION} `, 'background:#ff8a50;color:#fff', '');
