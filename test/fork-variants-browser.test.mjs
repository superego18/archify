// Fork extension test (dev_chanju): viewer state follows a variant change.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ChromeVisualBrowser, findChrome } from '../archify/bin/visual-check.mjs';

const root = fileURLToPath(new URL('../archify/', import.meta.url));
const chrome = process.env.ARCHIFY_CHROME ? findChrome() : null;

// a reaches d through b for one option and through c for the other.
const diagram = {
  schema_version: 1, diagram_type: 'architecture',
  meta: { title: 'Variant route', quality_profile: 'standard', output: 'diagram.html' },
  variants: [{ id: 'link', label: 'Link', options: [{ id: 'top', label: 'Top' }, { id: 'bottom', label: 'Bottom' }] }],
  components: [
    { id: 'a', type: 'frontend', label: 'A', pos: [40, 200], size: [120, 60] },
    { id: 'b', type: 'database', label: 'B', pos: [300, 80], size: [120, 60], when: { link: 'top' } },
    { id: 'c', type: 'database', label: 'C', pos: [300, 320], size: [120, 60], when: { link: 'bottom' } },
    { id: 'd', type: 'backend', label: 'D', pos: [560, 200], size: [120, 60] },
  ],
  connections: [
    { from: 'a', to: 'b', label: 'up' }, { from: 'b', to: 'd', label: 'over' },
    { from: 'a', to: 'c', label: 'down' }, { from: 'c', to: 'd', label: 'under' },
  ],
};

test('route and lens highlights are rebuilt for the chosen combination', {
  skip: chrome ? false : 'Set ARCHIFY_CHROME to run real-browser variant checks.',
}, async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'archify-variants-browser-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const source = path.join(dir, 'diagram.json');
  const output = path.join(dir, 'diagram.html');
  fs.writeFileSync(source, JSON.stringify(diagram));
  execFileSync(process.execPath, [path.join(root, 'bin/archify.mjs'), 'render', 'architecture', source, output]);

  const browser = new ChromeVisualBrowser(chrome);
  t.after(() => browser.close());
  const session = await browser.sessionPromise;
  const send = (method, params = {}) => browser.cdp.send(method, params, session);
  async function run(expression) {
    const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    assert.equal(result.exceptionDetails, undefined, result.exceptionDetails?.exception?.description);
    return result.result?.value;
  }
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  const loaded = browser.cdp.waitFor('Page.loadEventFired', session);
  await send('Page.navigate', { url: pathToFileURL(output).href });
  await loaded;
  await run('(async () => { await document.fonts.ready; await Archify.viewerChromeLayout.whenStable(); })()');

  const pick = (option) => run(`document.querySelector('#fork-variant-panel button[data-option="${option}"]').click()`);
  const route = () => run(`(() => ({
    nodes: (Archify.routeProbe.result() || {}).nodes || null,
    mode: Archify.routeProbe.active(),
    marked: [...document.querySelectorAll('svg [data-route-match]')].map(e => e.getAttribute('data-node-id') || e.getAttribute('data-variant-node-id')).filter(Boolean),
    hash: location.hash,
  }))()`);

  await run(`Archify.routeProbe.begin({ source: 'a', focusNode: false }); Archify.routeProbe.choose('d')`);
  assert.deepEqual((await route()).nodes, ['a', 'b', 'd']);
  await pick('bottom');
  let state = await route();
  assert.deepEqual(state.nodes, ['a', 'c', 'd'], 'both ends remain, so the route is found again');
  assert.deepEqual(state.marked.sort(), ['a', 'c', 'd'], 'no highlight stays on the hidden path');
  assert.equal(state.hash, '#route=a~d');

  await pick('top');
  await run(`Archify.routeProbe.begin({ source: 'a', focusNode: false }); Archify.routeProbe.choose('b')`);
  await pick('bottom');
  state = await route();
  assert.equal(state.mode, null, 'a route whose end is hidden is cleared');
  assert.deepEqual(state.marked, []);
  assert.equal(state.hash, '');

  await run(`Archify.semanticLens.select('database')`);
  await pick('top');
  const lens = await run(`(() => ({
    active: Archify.semanticLens.active(),
    selected: [...document.querySelectorAll('svg [data-lens-selected]')].map(e => e.getAttribute('data-node-id') || e.getAttribute('data-variant-node-id')),
  }))()`);
  assert.deepEqual(lens, { active: ['database'], selected: ['b'] }, 'the lens counts the shown combination');

  // A zoomed canvas pans from a press; the panel keeps its presses.
  await run('Archify.semanticLens.clear(); Archify.view.zoomIn()');
  const point = await run(`(() => { const r = document.querySelector('#fork-variant-panel button[data-option="bottom"]').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`);
  for (const type of ['mousePressed', 'mouseReleased']) {
    await send('Input.dispatchMouseEvent', { type, x: point[0], y: point[1], button: 'left', clickCount: 1 });
  }
  assert.equal(await run(`document.querySelector('#fork-variant-panel button[data-option="bottom"]').getAttribute('aria-pressed')`), 'true');
});

test('automatic variant changes apply the checked cards and canvas, including linked nodes', {
  skip: chrome ? false : 'Set ARCHIFY_CHROME to run real-browser variant checks.',
}, async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'archify-variants-auto-browser-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const input = JSON.parse(JSON.stringify(diagram));
  input.layout = { mode: 'auto' };
  input.components.forEach(component => { delete component.pos; delete component.size; });
  input.components.find(component => component.id === 'c').label = 'A wider optional database';
  input.components.find(component => component.id === 'c').href = 'database.html';
  const source = path.join(dir, 'diagram.json');
  const output = path.join(dir, 'diagram.html');
  fs.writeFileSync(source, JSON.stringify(input));
  execFileSync(process.execPath, [path.join(root, 'bin/archify.mjs'), 'render', 'architecture', source, output]);
  const browser = new ChromeVisualBrowser(chrome);
  t.after(() => browser.close());
  const session = await browser.sessionPromise;
  const send = (method, params = {}) => browser.cdp.send(method, params, session);
  async function run(expression) {
    const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    assert.equal(result.exceptionDetails, undefined, result.exceptionDetails?.exception?.description);
    return result.result?.value;
  }
  const loaded = browser.cdp.waitFor('Page.loadEventFired', session);
  await send('Page.navigate', { url: pathToFileURL(output).href });
  await loaded;
  await run('(async () => { await document.fonts.ready; await Archify.viewerChromeLayout.whenStable(); })()');
  for (const key of ['bottom', 'top', 'bottom']) {
    const state = await run(`(() => {
      __archifyVariants.set('${key}');
      const data = JSON.parse(document.getElementById('fork-variants-data').textContent);
      const expected = new DOMParser().parseFromString(data.layouts['${key}'].svg.slice(data.layouts['${key}'].svg.indexOf('<svg'), data.layouts['${key}'].svg.indexOf('</svg>') + 6), 'text/html');
      const svg = document.querySelector('svg[data-quality-profile]');
      return {
        nodes: [...svg.querySelectorAll('g[data-node-id]')].map(node => ({
          id: node.getAttribute('data-node-id'),
          actual: node.innerHTML,
          expected: expected.querySelector('g[data-node-id="' + node.getAttribute('data-node-id') + '"]')?.innerHTML || expected.documentElement.outerHTML,
        })),
        viewBox: svg.getAttribute('viewBox'),
        expectedViewBox: '0 0 ' + data.layouts['${key}'].viewBox.join(' '),
        outline: [...document.querySelectorAll('[data-outline-node]')].filter(button => button.closest('li').style.display !== 'none').map(button => button.getAttribute('data-outline-node')).sort(),
        legendBaseline: [...svg.querySelectorAll('[data-legend] text')].filter(node => !node.closest('[data-legend-bridge-runtime]')).map(node => +node.getAttribute('y')),
        expectedLegendBaseline: [...expected.querySelectorAll('[data-legend] text')].map(node => +node.getAttribute('y')),
        hiddenLink: !!svg.querySelector('a[style*="display: none"] g[data-variant-node-id="c"]'),
      };
    })()`);
    assert.equal(state.viewBox, state.expectedViewBox);
    assert.deepEqual(state.nodes.map(node => node.id).sort(), ['a', key === 'top' ? 'b' : 'c', 'd']);
    assert.deepEqual(state.outline, state.nodes.map(node => node.id).sort(), 'outline follows the current combination');
    assert.deepEqual(state.legendBaseline, state.expectedLegendBaseline, 'legend uses the checked scene geometry');
    await run(`Archify.finder.open(); document.getElementById('node-finder-input').value = ''; document.getElementById('node-finder-input').dispatchEvent(new Event('input'));`);
    const found = await run(`(() => [...document.querySelectorAll('#node-finder-results [data-node-id], #node-finder-results [data-finder-node]')].map(node => node.getAttribute('data-node-id') || node.getAttribute('data-finder-node')))()`);
    assert.deepEqual(found.sort(), state.nodes.map(node => node.id).sort(), 'finder includes the new node and excludes the hidden old node');
    for (const node of state.nodes) assert.equal(node.actual, node.expected, `checked card ${node.id} in ${key}`);
    if (key === 'top') assert.equal(state.hiddenLink, true, 'hidden linked node cannot remain clickable');
  }
  const focus = await run(`(() => {
    Archify.focus.set('a', { toggle: false });
    __archifyVariants.set('top');
    return { active: Archify.focus.active(), selected: document.querySelector('g[data-node-id="a"]').getAttribute('aria-pressed') };
  })()`);
  if (process.env.ARCHIFY_VARIANT_SCREENSHOT) {
    await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await run("Archify.finder.close({ restoreFocus: false }); Archify.focus.clear({ updateUrl: false }); __archifyVariants.set('bottom');");
    await run('(async () => { await document.fonts.ready; await Archify.viewerChromeLayout.whenStable(); })()');
    const collapsed = await run(`(() => {
      const heading = document.querySelector('#fork-variant-panel > button');
      if (heading.getAttribute('aria-expanded') === 'true') heading.click();
      return heading.getAttribute('aria-expanded');
    })()`);
    assert.equal(collapsed, 'false');
    const capture = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    fs.writeFileSync(process.env.ARCHIFY_VARIANT_SCREENSHOT, Buffer.from(capture.data, 'base64'));
  }
  assert.equal(focus.active, 'a');
  assert.equal(focus.selected, 'true', 'a surviving focus is restored on the new card geometry');
});
