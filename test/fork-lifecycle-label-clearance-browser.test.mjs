import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { findChrome, runBrowserCheck } from '../archify/bin/visual-check.mjs';

const cli = fileURLToPath(new URL('../archify/bin/archify.mjs', import.meta.url));
const diagnosticCode = 'viewer/lifecycle-label-route-overlap';

function obscureRoute(html, id, { textOnly = false } = {}) {
  const route = html.match(new RegExp(`<path[^>]*data-edge-id="${id}"[^>]*data-composition-points="([^"]+)"`));
  assert.ok(route, `route ${id} exists`);
  const points = route[1].split(';').map((point) => point.split(',').map(Number));
  const [a, b] = points.slice(1, 3);
  return html.replace(new RegExp(`(<g data-detail="context"[^>]*data-edge-id="${id}")([^>]*>)([\\s\\S]*?)(</g>)`),
    (_, opening, attrs, contents, closing) => {
      const rect = contents.match(/<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"[^>]*\/>/);
      assert.ok(rect, 'the label has an opaque background');
      const [x, y, width, height] = rect.slice(1).map(Number);
      const dx = (a[0] + b[0]) / 2 - x - width / 2;
      const dy = a[1] - y - height / 2;
      return `${opening} transform="translate(${dx} ${dy})"${attrs}${textOnly ? contents.replace(rect[0], '') : contents}${closing}`;
    });
}

test('Lifecycle showcase rejects labels hiding their own skip and self-loop routes', async (t) => {
  if (!Object.hasOwn(process.env, 'ARCHIFY_CHROME')) return t.skip('Set ARCHIFY_CHROME for real browser checks');
  const chrome = findChrome();
  assert.ok(chrome, 'the configured browser gate requires Chrome');
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'archify-lifecycle-label-clearance-'));
  t.after(() => fs.rmSync(scratch, { recursive: true, force: true }));
  const input = path.join(scratch, 'model.json');
  const clean = path.join(scratch, 'clean.html');
  fs.writeFileSync(input, JSON.stringify({
    schema_version: 3, diagram_type: 'lifecycle',
    meta: { title: 'Request states', output: 'clean.html', quality_profile: 'showcase' },
    mainPath: ['queued', 'failed', 'completed'],
    states: [
      { id: 'queued', type: 'waiting', label: 'Queued' },
      { id: 'failed', type: 'failure', label: 'Check failed' },
      { id: 'completed', type: 'success', label: 'Completed' },
    ],
    transitions: [
      { id: 'check-failed', from: 'queued', to: 'failed', label: 'check [failed] / record error' },
      { id: 'saved', from: 'queued', to: 'completed', label: 'save [valid] / commit' },
      { id: 'saved-after-retry', from: 'failed', to: 'completed', label: 'retry [valid] / commit' },
      { id: 'retry-failed', from: 'failed', to: 'failed', label: 'retry [failed] / update error' },
    ],
  }));
  execFileSync(process.execPath, [cli, 'render', 'lifecycle', input, clean]);
  const source = fs.readFileSync(clean, 'utf8');
  const cleanResult = await runBrowserCheck({ artifactPath: clean, chromePath: chrome });
  assert.equal(cleanResult.exitCode, 0, JSON.stringify(cleanResult.receipt.diagnostics));

  const bad = path.join(scratch, 'occluded.html');
  fs.writeFileSync(bad, obscureRoute(obscureRoute(source, 'saved'), 'retry-failed'));
  const badResult = await runBrowserCheck({ artifactPath: bad, chromePath: chrome });
  const issues = badResult.receipt.diagnostics.filter(({ code }) => code === diagnosticCode);
  assert.equal(badResult.exitCode, 1);
  assert.deepEqual(new Set(issues.map(({ subject }) => subject.graphic.id)), new Set(['saved', 'retry-failed']));
  for (const issue of issues) {
    assert.equal(issue.severity, 'error');
    assert.ok(issue.evidence.elements.includes('rect'), 'the plate obscures the route');
    assert.ok(issue.evidence.elements.includes('text'), 'the glyph box also overlaps the route');
  }

  // Removing the plate must not turn text crossing a line into a valid fix.
  const textOnly = path.join(scratch, 'text-only.html');
  fs.writeFileSync(textOnly, obscureRoute(source, 'retry-failed', { textOnly: true }));
  const textResult = await runBrowserCheck({ artifactPath: textOnly, chromePath: chrome });
  const textIssue = textResult.receipt.diagnostics.find(({ code }) => code === diagnosticCode);
  assert.equal(textResult.exitCode, 1);
  assert.deepEqual(textIssue.evidence.elements, ['text']);

  const standard = path.join(scratch, 'standard.html');
  fs.writeFileSync(standard, fs.readFileSync(bad, 'utf8').replace('data-quality-profile="showcase"', 'data-quality-profile="standard"'));
  const standardResult = await runBrowserCheck({ artifactPath: standard, chromePath: chrome });
  assert.equal(standardResult.exitCode, 0, 'standard preserves its historical inline label compatibility');
  assert.equal(standardResult.receipt.diagnostics.some(({ code }) => code === diagnosticCode), false);
});
