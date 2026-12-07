import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const source = join(root, 'src');
const output = join(root, 'dist');
const license = join(root, 'LICENSE');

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
hash.update(await readFile(new URL(import.meta.url)));
const files = [];
for (const file of (await list(source)).sort()) {
  const name = relative(source, file).split(sep).join('/');
  const content = await readFile(file);
  hash.update(name + '\0');
  hash.update(content);
  files.push({ name, content });
}
const licenseContent = await readFile(license);
const version = hash.digest('hex').slice(0, 16);
const versioned = (url) => url + '?v=' + version;

function buildContent(name, content) {
  if (name.endsWith('.html')) {
    return content.toString().replace(/\b(src|href)="(\.\/[\w.-]+\.(?:js|css))"/g,
      (_, attribute, url) => attribute + '="' + versioned(url) + '"');
  }
  if (name.endsWith('.js')) {
    return content.toString().replace(/(\b(?:from|import)\s+)(['"])(\.\/[\w.-]+\.js)\2/g,
      (_, keyword, quote, url) => keyword + quote + versioned(url) + quote);
  }
  return content;
}

const assets = [];
await write('LICENSE', licenseContent);
for (const { name, content } of files) {
  if (name === 'sw.template.js') continue;
  if (name !== 'refresh.html' && name !== 'refresh.js') {
    const url = './' + name;
    assets.push(/\.(?:js|css|wav|mp3)$/.test(name) ? versioned(url) : url);
  }
  await write(name, buildContent(name, content));
}
const worker = (await readFile(join(source, 'sw.template.js'), 'utf8'))
  .replace('__RELEASE__', JSON.stringify(version))
  .replace('__ASSETS__', JSON.stringify(assets));
await write('sw.js', worker);
console.log('Built Say It Here release ' + version + ' with ' + assets.length + ' offline assets.');
