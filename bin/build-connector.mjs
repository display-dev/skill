import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { lstatSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isUtf8 } from 'node:buffer';
import { isDeepStrictEqual } from 'node:util';

const root = fileURLToPath(new URL('../connector/display-dev', import.meta.url));
const paths = ['SKILL.md', 'references/workflows.md'];

function checkDirectory(dir, names) {
  if (!lstatSync(dir).isDirectory() || !isDeepStrictEqual(readdirSync(dir).sort(), names)) {
    throw new Error('Unexpected connector directory contents');
  }
}

// A fixed, Markdown-only edition. The receiving SDK independently parses the
// frontmatter and recomputes these entries from the final UTF-8 bytes.
export function buildConnector(dir = root) {
  dir = resolve(dir);
  checkDirectory(dir, ['SKILL.md', 'references']);
  checkDirectory(join(dir, 'references'), ['workflows.md']);
  const files = {};
  const resources = paths.map((path) => {
    const file = join(dir, path);
    const stat = lstatSync(file);
    if (!stat.isFile() || (stat.mode & 0o111) || stat.size > 100_000) {
      throw new Error(`Invalid connector file: ${path}`);
    }
    const bytes = readFileSync(file);
    if (!isUtf8(bytes) || !bytes.length || bytes.includes(0)) throw new Error(`Invalid text: ${path}`);
    files[path] = bytes.toString('utf8');
    return {
      uri: 'skill://display-dev/' + path,
      digest: 'sha256:' + createHash('sha256').update(bytes).digest('hex'),
      size: bytes.length,
    };
  });

  const header = /^---\nname: display-dev\ndescription: ([^\n]+)\n---\n/.exec(files['SKILL.md']);
  if (!header) throw new Error('Expected only the connector name and description');
  for (const [path, text] of Object.entries(files)) {
    if (/^\s*\[[^\n]+\]:/m.test(text)) throw new Error('Use inline connector links only');
    const links = [...text.matchAll(/\]\(([^)]*)\)/g)].map((match) => match[1]);
    const local = links.filter((link) => !link.startsWith('https://display.dev/docs/'));
    if (path === 'SKILL.md' ? local.length !== 1 || local[0] !== paths[1] : local.length !== 0) {
      throw new Error(`Unexpected connector links in ${path}`);
    }
  }
  return {
    skill: {
      uri: resources[0].uri,
      frontmatter: { name: 'display-dev', description: header[1] },
      resources,
    },
    files,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  checkDirectory(join(root, '..'), ['display-dev']);
  const payload = buildConnector();
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
  if (git('status', '--porcelain', '--', '.', '../../bin/build-connector.mjs')) {
    throw new Error('Commit connector changes before exporting a revision');
  }
  const sourceSha = git('rev-parse', 'HEAD');
  console.log(JSON.stringify({ sourceSha, ...payload }, null, 2));
}
