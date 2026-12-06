import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const source = join(root, 'src');
const output = join(root, 'dist');

async function list(directory) {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (entry.isDirectory()) files.push(...await list(join(directory, entry.name)));
    else if (entry.isFile()) files.push(join(directory, entry.name));
  }
  return files;
}

async function write(name, content) {
  const path = join(output, name);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, content);
}

const hash = createHash('sha256');
const assets = [];
for (const file of (await list(source)).sort()) {
  const name = relative(source, file).split(sep).join('/');
  const content = await readFile(file);
  hash.update(name + '\0');
  hash.update(content);
  if (name !== 'sw.template.js') {
    if (name !== 'refresh.html' && name !== 'refresh.js') assets.push('./' + name);
    await write(name, content);
  }
}
const version = hash.digest('hex').slice(0, 16);
const worker = (await readFile(join(source, 'sw.template.js'), 'utf8'))
  .replace('__RELEASE__', JSON.stringify(version))
  .replace('__ASSETS__', JSON.stringify(assets));
await write('sw.js', worker);
console.log('Built Say It Here release ' + version + ' with ' + assets.length + ' offline assets.');

