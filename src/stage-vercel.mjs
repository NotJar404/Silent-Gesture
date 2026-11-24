import { cp, copyFile } from 'node:fs/promises';

const output = new URL('../dist/', import.meta.url);
await cp(new URL('../public/', import.meta.url), output, { recursive: true });

const guideModules = [
  'shoko-guide.mjs',
  'shoko-site-guide.mjs',
  'sign-library.mjs',
  'sign-examples.mjs',
  'browse-vocabulary.mjs',
];

await Promise.all(guideModules.map(file =>
  copyFile(new URL(file, import.meta.url), new URL(file, output))
));
