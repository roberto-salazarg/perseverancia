// npm run check — abre la página en un Chrome headless (tu Chrome instalado),
// guarda una captura en screenshots/check.png y lista los errores de consola.
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync } from 'node:fs';

const URL = process.env.CHECK_URL || 'http://localhost:5173/';
const CHROME_PATHS = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
].filter(Boolean);
const executablePath = CHROME_PATHS.find((p) => existsSync(p));
if (!executablePath) {
  console.error('No encontré Chrome. Define CHROME_PATH.');
  process.exit(2);
}

// Si el servidor no está corriendo, arranco Vite aquí mismo.
let server = null;
async function ensureServer() {
  try {
    await fetch(URL);
  } catch {
    const { createServer } = await import('vite');
    const port = Number(new globalThis.URL(URL).port) || 5173;
    server = await createServer({ server: { port, strictPort: true } });
    await server.listen();
    console.log('Vite arrancado por el check en', URL);
  }
}

await ensureServer();
const browser = await chromium.launch({
  executablePath,
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });

const errors = [];
const warnings = [];
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(msg.text());
  else if (msg.type() === 'warning') warnings.push(msg.text());
});
page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
page.on('requestfailed', (r) => errors.push(`requestfailed: ${r.url()} ${r.failure()?.errorText}`));

await page.goto(URL, { waitUntil: 'load' });
await page.waitForFunction(() => window.__ready === true, null, { timeout: 20000 }).catch(() => {
  errors.push('La escena no marcó window.__ready en 20 s');
});
await page.waitForTimeout(1500);

mkdirSync('screenshots', { recursive: true });
await page.screenshot({ path: 'screenshots/check.png' });
await browser.close();
if (server) await server.close();

console.log('Captura: screenshots/check.png');
if (warnings.length) console.log(`Advertencias (${warnings.length}):\n - ` + warnings.join('\n - '));
if (errors.length) {
  console.log(`ERRORES (${errors.length}):\n - ` + errors.join('\n - '));
  process.exit(1);
}
console.log('Sin errores de consola ✔');
