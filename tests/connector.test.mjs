import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cpSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { buildConnector } from '../bin/build-connector.mjs';

test('exports one reproducible skill with a complete, byte-exact manifest', () => {
  const { skill, files } = buildConnector();
  assert.deepEqual(buildConnector(), { skill, files });
  assert.equal(skill.uri, 'skill://display-dev/SKILL.md');
  assert.equal(skill.frontmatter.name, 'display-dev');
  assert.deepEqual(Object.keys(files), ['SKILL.md', 'references/workflows.md']);
  assert.match(files['SKILL.md'], /references\/workflows.md/);
  assert.match(files['references/workflows.md'], /base_revision/);
  assert.match(files['references/workflows.md'], /base_version/);
  assert.deepEqual(skill.resources, Object.entries(files).map(([name, text]) => ({
    uri: 'skill://display-dev/' + name,
    digest: 'sha256:' + createHash('sha256').update(text).digest('hex'),
    size: Buffer.byteLength(text),
  })));
  assert.ok(skill.resources.reduce((size, entry) => size + entry.size, 0) <= 400_000);
});

test('rejects broken references, executable content and files outside the connector', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'display-connector-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  cpSync(new URL('../connector/display-dev/', import.meta.url), dir, { recursive: true });
  const alias = dir + '-alias';
  symlinkSync(dir, alias);
  t.after(() => rmSync(alias));
  assert.throws(() => buildConnector(alias + '/'), /directory/);
  const entry = join(dir, 'SKILL.md');
  const ref = join(dir, 'references/workflows.md');
  const extra = join(dir, 'extra.sh');
  const text = buildConnector(dir).files['SKILL.md'];
  writeFileSync(extra, 'extra');
  assert.throws(() => buildConnector(dir), /directory/);
  rmSync(extra);
  for (const invalid of [text + '\n[more]: ../missing.md', text.replace('](references/', '](../'), text.replace('name:', 'allowed-tools: all\nname:')]) {
    writeFileSync(entry, invalid);
    assert.throws(() => buildConnector(dir), /links|description/);
  }
  writeFileSync(entry, text);
  writeFileSync(ref, Buffer.from([255]));
  assert.throws(() => buildConnector(dir), /Invalid text/);
  writeFileSync(ref, 'é'.repeat(50_001));
  assert.throws(() => buildConnector(dir), /Invalid connector file/);
  rmSync(ref);
  assert.throws(() => buildConnector(dir), /directory/);
  symlinkSync(entry, ref);
  assert.throws(() => buildConnector(dir), /Invalid connector file/);
});
