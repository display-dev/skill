import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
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

test('keeps inline and staged source fields separate for Spaces creates and replacements', () => {
  const guide = buildConnector().files['references/workflows.md'];
  const section = guide.split('## Find and read')[0];
  assert.match(section, /`create_file` and `update_file`/);
  const fields = (row) => {
    const line = section.split('\n').find((line) => line.startsWith('| ' + row + ' |'));
    assert.ok(line, 'Missing source fields for ' + row);
    return [...line.matchAll(/`(\w+)`/g)].map((match) => match[1]).sort();
  };
  assert.deepEqual(fields('Inline'), ['content', 'content_type', 'filename']);
  assert.deepEqual(fields('Staged'), ['upload_id']);
  assert.match(section, /Omit `content`, `filename` and `content_type`/);
});

test('requires a separate idempotency key for each Spaces create, replacement, edit and reply', () => {
  const guide = buildConnector().files['references/workflows.md'].replace(/\s+/g, ' ');
  assert.match(guide, /new `idempotency_key` for each create, replacement, edit or comment reply/);
  assert.match(guide, /same (?:`idempotency_key`|idempotency key) and exact inputs/);
});

for (const [edition, path] of [
  ['connector', 'connector/display-dev/references/workflows.md'],
  ['installed', 'display-dev/references/spaces.md'],
]) {
  test(edition + ' checks Members only even when file grants match', () => {
    const text = readFileSync(new URL('../' + path, import.meta.url), 'utf8');
    const guide = text.split('## Verify a Spaces save')[1].split('## ')[0].replace(/\s+/g, ' ');
    assert.match(guide, /compare recorded grants.*do not claim.*can open/i);
    assert.match(guide, /same people.*Shared Space.*get_space_settings.*space_id.*before and after editing.*Space Manager/);
    assert.match(guide, /isMembersOnly.*true.*list_space_members.*root.*group/i);
    assert.match(guide, /Members only.*block.*without removing.*grant/i);
    assert.match(guide, /both checks.*account status.*external sharing.*deactivated/i);
    assert.match(guide, /active.*cannot prove.*eligibility.*missing evidence.*incomplete/i);
    assert.match(guide, /Display MCP alone.*stop before editing.*organization.*get_space_settings.*fresh.*after saving/i);
    assert.match(guide, /cannot verify eligibility.*settings.*denied.*stop before editing.*stop before replying/i);
    assert.match(guide, /both checks establish the same people and roles/);
  });
}

test('both editions distinguish a saved revision from an audience comparison', () => {
  const connector = buildConnector().files;
  const installed = (file) => readFileSync(new URL('../display-dev/' + file, import.meta.url), 'utf8');
  for (const entry of [connector['SKILL.md'], installed('SKILL.md')]) {
    assert.match(entry, /only when the connected tool advertises it/);
  }
  for (const text of [connector['references/workflows.md'], installed('references/spaces.md')]) {
    const guide = text.split('## Verify a Spaces save')[1].split('## ')[0].replace(/\s+/g, ' ');
    assert.match(guide, /older servers, local tools.*omit the option and use ordinary authorized reads/);
    assert.match(guide, /create_file.*verification.owner_only: true/);
    assert.match(guide, /edit_file.*verification.url.*original link/);
    assert.match(guide, /By default, call `get_file_access` after editing/);
    assert.match(guide, /Only for an explicit comparison.*`get_file_access` before editing/);
    assert.match(guide, /use the editor's connection for each check and follow all pages/);
    assert.match(guide, /inherited summaries.*redacted entries.*incomplete/);
    assert.match(guide, /default check.*group, Company or link.*without listing individual members.*do not block a reply/);
    assert.match(guide, /same-people comparison, stop if you cannot verify group or Company membership.*anyone with the link/);
    assert.match(guide, /private fallback and shared checks.*get_file_access.*omits email invitations/i);
    assert.match(guide, /current parent.*get_file.*Space root.*get_folder.*get_folder_access/);
    assert.match(guide, /each folder below the root.*missing ancestor.*incomplete.*Never confirm privacy from an owner row alone/);
    assert.match(guide, /matching grants alone cannot prove the same people still have access/i);
    assert.match(guide, /denied or incomplete baseline blocks the edit/);
    assert.match(guide, /mismatch, denial or incomplete result and stop before replying/);
    assert.match(guide, /explicitly requests .*content and link only.*Never switch to this path after a failed check/);
    assert.match(guide, /Never repeat a confirmed write/);
    assert.match(guide, /confirm no write occurred, omit `verify` once with the same key and other inputs/);
    assert.match(guide, /Keep sharing settings as they are.*requires no pre-edit call/);
    const workflow = text.replace(/\s+/g, ' ');
    assert.match(workflow, /`read_file` for the current source and (base|use its `revision_id`)/);
    assert.match(workflow, /after (those|all required) checks pass, reply/i);
  }
});

test('both editions distinguish HTML ZIP publishing from entry-only edits', () => {
  const installed = (file) => readFileSync(new URL('../display-dev/' + file, import.meta.url), 'utf8');
  const spaces = installed('references/spaces.md');
  assert.match(spaces, /dsp file create .*--entry/);
  assert.match(spaces, /dsp file update .*--base-revision/);
  const entryEdit = spaces.split('\n').find(line => line.includes('--source-mode entry'));
  assert.match(entryEdit, /dsp file update .*--content-type text\/html/);
  assert.doesNotMatch(entryEdit, /--entry\b/);
  assert.match(spaces, /--source-mode replace/);
  assert.match(spaces, /dsp file export .*\.html\.zip/);

  const connector = buildConnector().files;
  for (const [entry, references] of [
    [installed('SKILL.md'), spaces + '\n' + installed('references/staged-upload.md')],
    [connector['SKILL.md'], connector['references/workflows.md']],
  ]) {
    assert.match(entry, /multi-file HTML/i);
    const guide = references.replace(/\s+/g, ' ');
    assert.match(guide, /application\/vnd\.display\.html\+zip/);
    assert.match(guide, /only `filename` ending in `\.html\.zip` and `size_bytes`/i);
    assert.match(guide, /above 50 MB.{0,220}multipart/i);
    assert.doesNotMatch(guide, /`publish` uses a single transfer/);
    assert.match(guide, /`entry_path`/);
    assert.match(guide, /`source_mode: "replace"`/);
    assert.match(guide, /`read_file`.{0,110}opening page.{0,40}`export_file`/);
  }
});

test('keeps host attachments distinct from staging and covers exact retries', () => {
  const { files } = buildConnector();
  for (const guide of [files['references/workflows.md'],
    readFileSync(new URL('../display-dev/references/spaces.md', import.meta.url), 'utf8')]) {
    assert.match(guide, /host supports file uploads/);
    assert.match(guide, /Otherwise omit `file`/);
    assert.match(guide, /report\.html\.zip.*`create_file`/);
    assert.match(guide, /new ZIP to `update_file`/);
    assert.match(guide, /original\s+`base_revision`.*`idempotency_key`/);
    assert.match(guide, /\.textpack/);
  }
  assert.doesNotMatch(files['references/workflows.md'], /file_path/);
});

test('bounds attachment retries and limits multipart fallback to a definitive size refusal', () => {
  const { files } = buildConnector();
  for (const guide of [files['references/workflows.md'],
    readFileSync(new URL('../display-dev/references/spaces.md', import.meta.url), 'utf8')]) {
    const text = guide.replace(/\s+/g, ' ');
    assert.match(text, /If the save result is lost, retry only within 24 hours of the original attempt and with user approval/);
    assert.match(text, /After 24 hours, even the same key can create a duplicate\. Check the destination and version history/);
    assert.match(text, /generic `\.textpack`.{0,100}archive limit.{0,100}explicitly rejects.{0,100}50 MB limit, use multipart staging/);
    assert.match(text, /Never use this fallback for an uncertain save or an explicit Markdown package/);
  }
  assert.match(files['references/workflows.md'].replace(/\s+/g, ' '),
    /lost Spaces response, retry the exact write only within 24 hours of the original attempt/);
});
