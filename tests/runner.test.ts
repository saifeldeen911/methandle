import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import test from 'node:test';
import { loadJourney, patchHarResponseBodies, runJourney } from '../src/runner';

test('reports a missing journey file without a module-loader stack', async () => {
  await assert.rejects(
    () => loadJourney('missing.journey.ts'),
    /Journey file not found: missing\.journey\.ts/,
  );
});

test('patches only exact missing HAR response bodies', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'failure-matrix-runner-'));
  const harPath = join(directory, 'fixture.har');
  const recordedUrl = 'http://localhost:3000/?_rsc=recorded';
  const querylessUrl = 'http://localhost:3000/';

  try {
    await writeFile(harPath, JSON.stringify({
      log: {
        entries: [
          {
            request: { method: 'GET', url: recordedUrl },
            response: { status: 200, content: { mimeType: 'text/x-component' } },
          },
          {
            request: { method: 'GET', url: recordedUrl },
            response: { status: 200, content: { text: 'existing' } },
          },
          {
            request: { method: 'POST', url: recordedUrl },
            response: { status: 200 },
          },
          {
            request: { method: 'GET', url: querylessUrl },
            response: { status: 200 },
          },
        ],
      },
    }), 'utf8');

    await patchHarResponseBodies(harPath, [
      {
        method: 'GET',
        url: recordedUrl,
        status: 200,
        body: Buffer.from('captured'),
      },
      {
        method: 'GET',
        url: recordedUrl,
        status: 200,
        body: undefined,
      },
      {
        method: 'POST',
        url: recordedUrl,
        status: 200,
        body: Buffer.from('post-captured'),
      },
      {
        method: 'GET',
        url: 'http://localhost:3000/?_rsc=not-recorded',
        status: 200,
        body: Buffer.from('must not match by path'),
      },
    ]);

    const har = JSON.parse(await readFile(harPath, 'utf8')) as {
      log: { entries: Array<{ response: { content?: { text?: string; encoding?: string } } }> };
    };
    const [patched, existing, methodMatched, queryless] = har.log.entries;
    assert.equal(patched.response.content?.text, Buffer.from('captured').toString('base64'));
    assert.equal(patched.response.content?.encoding, 'base64');
    assert.equal(existing.response.content?.text, 'existing');
    assert.equal(methodMatched.response.content?.text, Buffer.from('post-captured').toString('base64'));
    assert.equal(methodMatched.response.content?.encoding, 'base64');
    assert.equal(queryless.response.content, undefined);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test('captures visible semantic loading signals and ignores incidental loading copy', async () => {
  const result = await runJourney(async (page) => {
    await page.setContent(`
      <div aria-busy="true"> Loading\n        cart... </div>
      <span aria-busy="true">Loading cart...</span>
      <div aria-busy="true" style="visibility: hidden">Hidden loading</div>
      <div aria-hidden="true"><div aria-busy="true">ARIA-hidden loading</div></div>
      <div id="temporary-loading" aria-busy="true">Loading account...</div>
      <div role="progressbar">Progress details</div>
      <progress aria-label="Download progress"></progress>
      <div role="progressbar" style="width: 0; height: 0">Zero-sized progress</div>
      <div role="status">Please wait...</div>
      <div role="status">Order placed successfully.</div>
      <p>Loading incidental copy is not a semantic signal.</p>
      <script>
        setTimeout(() => {
          document.querySelector('#temporary-loading').outerHTML = '<p>Could not load account. Try again.</p>';
        }, 500);
      </script>
    `);
  }, {
    baseUrl: 'http://shop.test',
  });

  assert.deepEqual(result.fingerprint.loadingState, {
    initial: [
      { source: 'aria-busy', text: 'Loading cart...' },
      { source: 'aria-busy', text: 'Loading account...' },
      { source: 'progressbar', text: 'Progress details' },
      { source: 'progressbar', text: 'Download progress' },
      { source: 'status', text: 'Please wait...' },
    ],
    persistent: [
      { source: 'aria-busy', text: 'Loading cart...' },
      { source: 'progressbar', text: 'Progress details' },
      { source: 'progressbar', text: 'Download progress' },
      { source: 'status', text: 'Please wait...' },
    ],
    observationWindowMs: 1000,
  });
});

test('keeps observation evidence when screenshot capture fails', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'methandle-screenshot-failure-'));
  const parentFile = join(directory, 'not-a-directory');
  const screenshotPath = join(parentFile, 'fault.png');

  try {
    await writeFile(parentFile, 'occupied', 'utf8');

    const result = await runJourney(async (page) => {
      await page.setContent('<main>valid observation</main>');
    }, {
      baseUrl: 'http://shop.test',
      screenshotPath,
    });

    assert.deepEqual(result.fingerprint.meaningfulVisibleText, ['valid observation']);
    assert.deepEqual(result.artifactDiagnostics, ['Screenshot capture failed.']);
    assert.equal(result.screenshotPath, undefined);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
