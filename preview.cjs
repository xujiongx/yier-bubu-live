const { chromium } = require('playwright-core');
const { pathToFileURL } = require('node:url');
(async () => {
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  });
  try {
    const p = await browser.newPage({ viewport: { width: 1256, height: 846 }, offline: true });
    p.setDefaultTimeout(30000);
    p.on('pageerror', console.error);
    p.on('console', (m) => {
      if (m.type() === 'error') console.error(m.text());
    });
    await p.goto(pathToFileURL(__dirname + '/index.html').href);
    await p.waitForTimeout(420);
    const snap = (name) => p.screenshot({ path: __dirname + '/' + name + '.png', timeout: 29000 });
    await snap('preview');
    await p.evaluate(() => document.getElementById('time').click());
    await p.waitForTimeout(400);
    await snap('night');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
