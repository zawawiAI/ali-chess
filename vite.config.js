import { defineConfig } from 'vite';
import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { splashes } from './scripts/splash-sizes.mjs';

export default defineConfig({
  base: './',
  plugins: [{
    name: 'ali-chess-offline',
    transformIndexHtml: {
      order: 'post',
      handler: () => splashes.map(({ name, media }) => ({
        tag: 'link',
        attrs: { rel: 'apple-touch-startup-image', href: `./splash/${name}.png`, media },
        injectTo: 'head'
      }))
    },
    async writeBundle(options) {
      const dir = resolve(options.dir);
      const files = (await readdir(dir, { recursive: true, withFileTypes: true }))
        .filter((entry) => entry.isFile() && entry.name !== 'sw.js')
        .map((entry) => resolve(entry.parentPath, entry.name).slice(dir.length + 1)).sort();
      const template = await readFile('scripts/worker-template.js', 'utf8');
      const hash = createHash('sha256').update(template).update(JSON.stringify(files));
      for (const file of files) hash.update(await readFile(resolve(dir, file)));
      const version = hash.digest('hex').slice(0, 16);
      const worker = template
        .replace('__CACHE_NAME__', `'ali-chess:' + self.registration.scope + ':${version}'`)
        .replace('__PRECACHE__', JSON.stringify(files));
      await writeFile(resolve(dir, 'sw.js'), worker);
    }
  }]
});
