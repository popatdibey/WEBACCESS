import fs from 'fs';
import path from 'path';
import { chromium } from 'playwright';

const DEFAULT_ARGS = ['--no-sandbox', '--disable-setuid-sandbox'];

function findInstalledChromiumPath() {
  const candidates = [
    process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    '/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell',
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }

  const msPlaywrightDir = '/ms-playwright';
  if (fs.existsSync(msPlaywrightDir)) {
    const entries = fs.readdirSync(msPlaywrightDir);
    for (const entry of entries) {
      if (entry.startsWith('chromium_headless_shell-')) {
        const bin = path.join(msPlaywrightDir, entry, 'chrome-headless-shell-linux64', 'chrome-headless-shell');
        if (fs.existsSync(bin)) return bin;
      }
      if (entry.startsWith('chromium-')) {
        const bin = path.join(msPlaywrightDir, entry, 'chrome-linux64', 'chrome');
        if (fs.existsSync(bin)) return bin;
      }
    }
  }

  return null;
}

export async function launchBrowser(extraOptions = {}) {
  try {
    return await chromium.launch({
      headless: true,
      args: DEFAULT_ARGS,
      ...extraOptions,
    });
  } catch (err) {
    const fallbackPath = findInstalledChromiumPath();
    if (fallbackPath) {
      return chromium.launch({
        headless: true,
        executablePath: fallbackPath,
        args: DEFAULT_ARGS,
        ...extraOptions,
      });
    }
    throw err;
  }
}
