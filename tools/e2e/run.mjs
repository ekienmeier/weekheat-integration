// The Playwright run (decisions.md, round 26; T8 in docs/design.md): `pnpm run e2e`. It makes the
// demo instance's home afresh (seed.mjs), then does every step in each variant (browser.mjs) and
// takes the README's screenshots into docs/screenshots/. It needs the demo instance running:
// `uv run tools/devha.py demo up`. Never the live Home Assistant (ha.mjs).
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
import { newPage, openPanel, TEXTS, VARIANTS } from './browser.mjs';
import { login, Socket } from './ha.mjs';
import { seed } from './seed.mjs';
import {
  cardsShow,
  draggedPlanIsSaved,
  exceptionIsSetAndRemoved,
  pageShowsTheRooms,
  setpointReachesTheThermostat,
} from './steps.mjs';

const SHOTS = new URL('../../docs/screenshots/', import.meta.url); // the README's screenshots
// The steps, in order; the cards come last, as they leave the page.
const STEPS = [
  pageShowsTheRooms,
  setpointReachesTheThermostat,
  exceptionIsSetAndRemoved,
  draggedPlanIsSaved,
  cardsShow,
];

/**
 * A screenshot taker for a variant: of the page, or of one part of it; none without shots.
 * @param {import('playwright').Page} page
 * @param {import('./browser.mjs').Variant} variant
 * @returns {(name: string, target?: import('playwright').Locator) => Promise<void>}
 */
function shooter(page, variant) {
  return async (name, target) => {
    if (!variant.shots) return;
    const path = new URL(`${name}.png`, SHOTS).pathname;
    await page.waitForTimeout(500); // let transitions end
    await (target ?? page).screenshot({ path, animations: 'disabled' });
    console.log(`  screenshot ${path}`);
  };
}

/**
 * Every step in one variant.
 * @param {import('playwright').Browser} browser
 * @param {import('./browser.mjs').Variant} variant
 * @param {{tokens: Record<string, unknown>, socket: Socket}} ha
 */
async function runVariant(browser, variant, { tokens, socket }) {
  const page = await newPage(browser, variant, tokens);
  await openPanel(page, variant);
  const run = { page, variant, text: TEXTS[variant.language], tokens, socket };
  const shot = shooter(page, variant);
  for (const step of STEPS) {
    await step({ ...run, shot });
    console.log(`  ok ${step.name}`);
  }
  await page.context().close();
}

/**
 * Every variant in a browser of its own.
 * @param {{tokens: Record<string, unknown>, socket: Socket}} ha
 */
async function runAll(ha) {
  const browser = await chromium.launch();
  try {
    for (const variant of VARIANTS) {
      console.log(variant.name);
      await runVariant(browser, variant, ha);
    }
  } finally {
    await browser.close();
  }
}

/** Seed the demo home, then run every variant. */
async function main() {
  mkdirSync(SHOTS, { recursive: true });
  const tokens = await login();
  await seed(tokens);
  console.log('Seeded the demo home');
  const socket = await Socket.open(tokens);
  try {
    await runAll({ tokens, socket });
  } finally {
    socket.close();
  }
}

await main();
