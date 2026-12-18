// The browser side of the Playwright run (decisions.md, round 26): a page of the demo instance in
// one variant (language, theme, desktop or phone), logged in as tools/devha.py's user.
import { devices } from 'playwright';
import de from '../../frontend/src/i18n/de.js';
import en from '../../frontend/src/i18n/en.js';
import { BASE } from './ha.mjs';

/**
 * @typedef {object} Variant One way the page is seen.
 * @property {string} name for the log
 * @property {'en' | 'de'} language
 * @property {boolean} dark
 * @property {boolean} phone
 * @property {boolean} [shots] whether its screenshots are taken
 */

/** The variants: every step in English and German, light and dark, on a desktop and a phone. */
export const VARIANTS = /** @type {Variant[]} */ ([
  { name: 'en desktop light', language: 'en', dark: false, phone: false, shots: true },
  { name: 'en phone dark', language: 'en', dark: true, phone: true, shots: true },
  { name: 'de desktop dark', language: 'de', dark: true, phone: false },
  { name: 'de phone light', language: 'de', dark: false, phone: true },
]);

/** The page's texts by language, from the frontend's own (frontend/src/i18n/). */
export const TEXTS = { en, de };

const DESKTOP = { viewport: { width: 1280, height: 1000 } }; // a laptop's window
const PHONE = devices['iPhone 13']; // a phone with touch

/**
 * A new page in a variant, logged in.
 * @param {import('playwright').Browser} browser
 * @param {Variant} variant
 * @param {Record<string, unknown>} tokens
 * @returns {Promise<import('playwright').Page>}
 */
export async function newPage(browser, variant, tokens) {
  const look = variant.phone ? PHONE : { ...DESKTOP, deviceScaleFactor: variant.shots ? 2 : 1 };
  const scheme = variant.dark ? 'dark' : 'light';
  const options = { ...look, colorScheme: scheme, locale: variant.language };
  const context = await browser.newContext(/** @type {object} */ (options));
  const settings = { tokens, language: variant.language, dark: variant.dark };
  await context.addInitScript(remember, settings);
  return context.newPage();
}

/**
 * In the page, before Home Assistant's frontend starts: the login, the language and the theme.
 * @param {{tokens: Record<string, unknown>, language: string, dark: boolean}} settings
 */
function remember({ tokens, language, dark }) {
  localStorage.setItem('hassTokens', JSON.stringify(tokens));
  localStorage.setItem('selectedLanguage', JSON.stringify(language));
  localStorage.setItem('selectedTheme', JSON.stringify({ theme: 'default', dark }));
}

/**
 * Open Weekheat's page and wait until its rooms show.
 * @param {import('playwright').Page} page
 * @param {Variant} variant
 */
export async function openPanel(page, variant) {
  await page.goto(`${BASE}/weekheat`);
  const heading = page.getByRole('heading', { name: TEXTS[variant.language].rooms, exact: true });
  await heading.waitFor({ timeout: 60_000 });
  await page.locator('.room-button').first().waitFor();
}
