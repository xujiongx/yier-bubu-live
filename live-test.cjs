const { chromium } = require('playwright-core');
const { pathToFileURL } = require('node:url');
const fs = require('node:fs'),
  assert = require('node:assert/strict');
(async () => {
  const b = await chromium.launch({
    channel: 'chrome',
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  });
  const issues = [];
  try {
    const p = await b.newPage({
      viewport: { width: 1152, height: 752 },
      offline: true,
      acceptDownloads: true,
    });
    p.setDefaultTimeout(10000);
    p.on('pageerror', (e) => issues.push(e.message));
    p.on('console', (m) => {
      if (m.type() === 'error' || m.text().includes('PropertyBinding')) issues.push(m.text());
    });
    await p.addInitScript(() => {
      let next,
        stamp = 4800;
      window.requestAnimationFrame = (fn) => {
        next = fn;
        return 1;
      };
      performance.now = () => stamp;
      window.advance = (ms) => {
        stamp += ms;
        next(stamp);
      };
    });
    await p.goto(pathToFileURL(__dirname + '/index.html').href);
    await p.waitForFunction(() => !!document.body.dataset.ready, null, { polling: 100 });
    const advance = (ms) => p.evaluate((ms) => window.advance(ms), ms);
    const click = (id) => p.evaluate((id) => document.getElementById(id).click(), id);
    async function inspect(name, right = name) {
      const pair = await p.evaluate(() => [
        document.querySelector('#view').dataset.left,
        document.querySelector('#view').dataset.right,
      ]);
      assert.deepEqual(pair, [name, right]);
    }
    async function save(name) {
      if (process.argv.includes('--preview')) {
        const base = name === 'preview' ? __dirname : __dirname + '/screenshots';
        fs.mkdirSync(base, { recursive: true });
        await p.screenshot({ path: base + '/' + name + '.png', timeout: 30000 });
      }
    }
    await p.addStyleTag({ content: '*{transition:none!important}' });
    await advance(447);
    await inspect('Idle');
    await save('preview');
    await click('focus');
    await advance(230);
    await save('close');
    async function mood(name, who = 'both', loop = false) {
      await click('emotes');
      await p.evaluate(
        ([name, who, loop]) => {
          document.querySelector('input[name=who][value="' + who + '"]').click();
          document.querySelector('#loop').checked = loop;
          document.querySelector('[data-clip="' + name + '"]').click();
        },
        [name, who, loop],
      );
      assert.equal(await p.getAttribute('#emotes', 'aria-expanded'), 'false');
    }
    const expressions = [
      ['Cheer', 680],
      ['Shy', 1500],
      ['Wow', 680],
      ['Nap', 2400],
      ['Stretch', 1700],
      ['Pout', 1400],
    ];
    if (process.argv.includes('--frames')) {
      const folder = process.argv[process.argv.indexOf('--frames') + 1];
      fs.mkdirSync(folder, { recursive: true });
      await p.addStyleTag({
        content: 'header,.tools,nav,#notice,#tooltip{display:none!important}',
      });
      let frame = 0;
      for (const [id, count] of [
        ['Cheer', 36],
        ['Shy', 45],
        ['Wow', 33],
        ['Nap', 72],
        ['Stretch', 51],
        ['Pout', 42],
      ]) {
        await mood(id);
        for (let i = 0; i < count; i++) {
          await advance(1000 / 15);
          await p.screenshot({
            path: folder + '/' + String(frame++).padStart(3, '0') + '.png',
            clip: { x: 244, y: 71, width: 664, height: 524 },
          });
        }
      }
      return;
    }
    await click('focus');
    await click('emotes');
    await advance(100);
    await save('palette');
    await p.keyboard.press('Escape');
    assert.equal(await p.getAttribute('#emotes', 'aria-expanded'), 'false');
    for (const [name, t] of expressions) {
      await mood(name);
      await advance(t);
      assert.equal(await p.getAttribute('#focus', 'aria-pressed'), 'true');
      await inspect(name);
      await save(name.toLowerCase());
      await advance(5000);
      await inspect('Idle');
    }
    await mood('Wow', '0', true);
    await advance(8700);
    await inspect('Wow', 'Idle');
    await mood('Nap', '1', true);
    await advance(1650);
    await inspect('Wow', 'Nap');
    await save('pair');
    await click('emotes');
    await click('stopMood');
    await advance(230);
    await inspect('Idle');
    await mood('Cheer', 'both', true);
    for (const [id, time] of [
      ['hug', 1460],
      ['tea', 2160],
      ['walk', 1390],
      ['dance', 300],
    ]) {
      await click(id);
      await advance(time);
      await inspect(id[0].toUpperCase() + id.slice(1));
      await save(id);
      if (id !== 'dance') {
        await advance(5300);
        await inspect('Idle');
      }
    }
    await click('dance');
    await advance(150);
    await inspect('Idle');
    await click('people');
    for (const [toy, model] of [
      ['yierDownload', 'yier'],
      ['bubuDownload', 'bubu'],
    ]) {
      const [a] = await Promise.all([p.waitForEvent('download'), click(toy)]);
      assert.ok(
        fs
          .readFileSync(await a.path())
          .equals(fs.readFileSync(__dirname + '/models/' + model + '.glb')),
      );
    }
    await p.setInputFiles('#file', [
      __dirname + '/models/yier.glb',
      __dirname + '/models/bubu.glb',
    ]);
    await p.waitForFunction(() => !document.querySelector('#picker').open, null, { polling: 100 });
    await click('people');
    assert.match(await p.innerText('#message'), /12 个内置动作/);
    await click('close');
    await mood('Pout');
    await advance(850);
    await inspect('Pout');
    await click('dance');
    await advance(410);
    await inspect('Dance');
    const getCrop = () => p.screenshot({ clip: { x: 314, y: 210, width: 488, height: 371 } });
    const crop = await getCrop();
    await advance(600);
    assert.ok(!crop.equals(await getCrop()));
    await click('time');
    await advance(150);
    await save('night');
    await click('time');
    await click('people');
    await click('restore');
    await advance(300);
    for (const [width, height] of [
      [390, 844],
      [320, 568],
      [768, 1024],
      [844, 390],
      [568, 320],
      [480, 320],
      [740, 360],
    ]) {
      await p.setViewportSize({ width, height });
      await p.evaluate(() => window.dispatchEvent(new Event('resize')));
      await advance(90);
      assert.ok(
        await p.evaluate(() =>
          [...document.querySelectorAll('nav button,.tools button')].every((b) => {
            let r = b.getBoundingClientRect();
            return (
              r.x >= 0 &&
              r.right <= innerWidth &&
              r.bottom <= innerHeight &&
              b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
            );
          }),
        ),
        width + ' controls',
      );
      if (width === 390) await save('mobile');
      await click('emotes');
      if (width === 390) await save('mobile-menu');
      assert.ok(
        await p.evaluate(() =>
          [...document.querySelectorAll('#moods button, #target label')].every((b) => {
            let r = b.getBoundingClientRect();
            return (
              r.x >= 0 &&
              r.right <= innerWidth &&
              r.y >= 0 &&
              r.bottom <= innerHeight &&
              b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
            );
          }),
        ),
        width + ' mood controls',
      );
      await click('emotes');
    }
    assert.deepEqual(issues, []);
    console.log(
      'Passed offline clips, 12 actions, separate controls, loops, model downloads, re-import, mobile and compact screens.',
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
