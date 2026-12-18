// The Playwright run's connection to the demo instance (decisions.md, round 26): its address, a
// login from tools/devha.py's refresh token, REST calls and a WebSocket. Never the live Home
// Assistant: the address is fixed to this machine's demo port.
import { readFileSync } from 'node:fs';

/** The demo instance's address (tools/devha.py demo). */
export const BASE = 'http://localhost:8126';
const REFRESH = new URL('../../.demoha/refresh_token', import.meta.url); // from tools/devha.py

/**
 * A fresh login: Home Assistant's tokens, as its frontend keeps them in localStorage.
 * @returns {Promise<Record<string, unknown>>}
 */
export async function login() {
  const refresh = readFileSync(REFRESH, 'utf8').trim();
  const fields = { grant_type: 'refresh_token', refresh_token: refresh, client_id: `${BASE}/` };
  const answer = await fetch(`${BASE}/auth/token`, {
    method: 'POST',
    body: new URLSearchParams(fields),
  });
  if (!answer.ok) throw new Error(`Login failed: ${answer.status}`);
  const tokens = await answer.json();
  const expires = Date.now() + tokens.expires_in * 1000;
  return { ...tokens, refresh_token: refresh, hassUrl: BASE, clientId: `${BASE}/`, expires };
}

/**
 * Call Home Assistant's REST API; its JSON answer.
 * @param {Record<string, unknown>} tokens
 * @param {string} path
 * @param {{method?: string, body?: unknown}} [request]
 * @returns {Promise<object>}
 */
export async function rest(tokens, path, { method, body } = {}) {
  const headers = { authorization: `Bearer ${tokens.access_token}` };
  const options = { method: method ?? (body === undefined ? 'GET' : 'POST'), headers };
  if (body !== undefined) Object.assign(options, { body: JSON.stringify(body) });
  const answer = await fetch(`${BASE}${path}`, options);
  if (!answer.ok) throw new Error(`${path}: ${answer.status} ${await answer.text()}`);
  return answer.json();
}

/** A WebSocket to Home Assistant: commands and their results, subscriptions and their events. */
export class Socket {
  /** @param {WebSocket} socket an authenticated socket */
  constructor(socket) {
    this.socket = socket;
    this.nextId = 1;
    /** @type {Map<number, (message: object) => void>} */
    this.waiting = new Map();
    socket.addEventListener('message', (event) => this.receive(JSON.parse(String(event.data))));
  }

  /**
   * Open and authenticate a socket.
   * @param {Record<string, unknown>} tokens
   * @returns {Promise<Socket>}
   */
  static async open(tokens) {
    const socket = new WebSocket(`${BASE.replace('http', 'ws')}/api/websocket`);
    await next(socket); // auth_required
    socket.send(JSON.stringify({ type: 'auth', access_token: tokens.access_token }));
    const answer = await next(socket);
    if (answer.type !== 'auth_ok') throw new Error(`WebSocket login failed: ${answer.type}`);
    return new Socket(socket);
  }

  /**
   * A message for a command or subscription that waits.
   * @param {object} message
   */
  receive(message) {
    this.waiting.get(message.id)?.(message);
  }

  /**
   * Send a command; its result. Raises Home Assistant's error.
   * @param {Record<string, unknown>} command
   * @returns {Promise<object>}
   */
  async call(command) {
    const message = await this.send(command, (answer) => answer.type === 'result');
    if (!message.success) throw new Error(`${command.type}: ${JSON.stringify(message.error)}`);
    return message.result;
  }

  /**
   * Subscribe; the first event.
   * @param {Record<string, unknown>} command
   * @returns {Promise<object>}
   */
  async first(command) {
    const message = await this.send(command, (answer) => answer.type === 'event');
    return message.event;
  }

  /**
   * Send a message and wait for the answer that fits.
   * @param {Record<string, unknown>} command
   * @param {(message: object) => boolean} fits
   * @returns {Promise<object>}
   */
  send(command, fits) {
    const id = this.nextId++;
    const answer = new Promise((resolve) => {
      this.waiting.set(id, (message) => {
        if (fits(message) || !message.success) resolve(message);
      });
    });
    this.socket.send(JSON.stringify({ ...command, id }));
    return answer;
  }

  /** Close the socket. */
  close() {
    this.socket.close();
  }
}

/**
 * The next message on a socket that is still being opened.
 * @param {WebSocket} socket
 * @returns {Promise<object>}
 */
function next(socket) {
  return new Promise((resolve, reject) => {
    socket.addEventListener('message', (event) => resolve(JSON.parse(String(event.data))), {
      once: true,
    });
    socket.addEventListener('error', () => reject(new Error('WebSocket failed')), { once: true });
  });
}
