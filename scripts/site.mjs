import { createServer } from 'node:http';
import { createReadStream, existsSync } from 'node:fs';
import { copyFile, cp, mkdir, readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { basename } from 'node:path';

const pages = new Map([
  ['/', 'legacy/silent-gesture-preview.html'],
  ['/silent-gesture-preview.html', 'legacy/silent-gesture-preview.html'],
  ['/learn', 'legacy/silent-gesture-learn.html'],
  ['/silent-gesture-learn.html', 'legacy/silent-gesture-learn.html'],
]);
const bundle = new URL('../dist/app.js', import.meta.url);
const libraryPreview = new URL('../output/sign-library-preview/', import.meta.url);
const guideModules = new Set([
  '/shoko/shoko-guide.mjs',
  '/shoko/shoko-site-guide.mjs',
  '/shoko/conversation-language.mjs',
  '/library/sign-library.mjs',
  '/library/sign-examples.mjs',
  '/library/browse-vocabulary.mjs',
  '/library/conversation-scenes.mjs',
]);
const guideAliases = new Map(Array.from(guideModules, path => [`/${basename(path)}`, path]));
const guideSource = path => new URL('../src' + path, import.meta.url);
const moduleAlias = path => `export * from "${path}";\n`;
const javascript = 'text/javascript; charset=utf-8';

async function stageSite() {
  const output = new URL('../dist/', import.meta.url);
  await cp(new URL('../public/', import.meta.url), output, { recursive: true });
  if (existsSync(new URL('index.json', libraryPreview))) {
    const destination = new URL('recording-previews/', output);
    const entries = await readdir(libraryPreview, { withFileTypes: true });
    const files = entries.filter(entry => entry.isFile()
      && /^(?:index\.json|[a-z0-9_-]+\.mp4)$/.test(entry.name));
    await mkdir(destination, { recursive: true });
    await Promise.all(files.map(({ name }) => copyFile(new URL(name, libraryPreview), new URL(name, destination))));
  }

  await Promise.all(Array.from(guideAliases, async ([alias, path]) => {
    const destination = new URL('.' + path, output);
    await mkdir(new URL('./', destination), { recursive: true });
    await copyFile(guideSource(path), destination);
    await writeFile(new URL('.' + alias, output), moduleAlias(path));
  }));
}

function json(response, status, data) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  response.end(JSON.stringify(data));
}

async function handleRequest(request, response) {
  const requestedPath = request.url?.split('?')[0];
  if (request.method === 'GET' && /^\/sign-messenger(?:-prototype)?\.html$/.test(requestedPath ?? '')) {
    response.writeHead(302, { Location: '/sign-messenger' });
    return response.end();
  }
  // Legacy pages share the same relative artwork URLs on disk and in the preview.
  const path = requestedPath?.startsWith('/public/assets/') ? requestedPath.slice('/public'.length) : requestedPath;
  const alias = guideAliases.get(path);
  if (request.method === 'GET' && alias) {
    response.writeHead(200, { 'Content-Type': javascript });
    return response.end(moduleAlias(alias));
  }
  if (request.method === 'GET' && path === '/recording-previews/index.json') {
    const manifest = await readFile(new URL('index.json', libraryPreview)).catch(() => null);
    if (!manifest) return json(response, 404, { error: 'No local recording previews' });
    response.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    return response.end(manifest);
  }
  const video = /^\/(media|recording-previews)\/([a-z0-9_-]+\.(mp4|webm))$/i.exec(path ?? '');
  if (request.method === 'GET' && video) {
    const file = video[1] === 'recording-previews'
      ? new URL(video[2], libraryPreview) : new URL('../public' + path, import.meta.url);
    const info = await stat(file).catch(() => null);
    if (!info?.isFile() || !info.size) return json(response, 404, { error: 'Recording unavailable' });
    const headers = { 'Content-Type': 'video/' + video[3].toLowerCase(), 'Accept-Ranges': 'bytes' };
    let start = 0;
    let end = info.size - 1;
    const range = request.headers.range;
    if (range) {
      const bytes = /^bytes=(\d*)-(\d*)$/.exec(range);
      if (bytes && (bytes[1] || bytes[2])) {
        start = bytes[1] ? Number(bytes[1]) : Math.max(0, info.size - Number(bytes[2]));
        if (bytes[1] && bytes[2]) end = Math.min(end, Number(bytes[2]));
      } else start = info.size;
      if (start >= info.size || start > end) {
        response.writeHead(416, { 'Content-Range': 'bytes */' + info.size });
        return response.end();
      }
      headers['Content-Range'] = `bytes ${start}-${end}/${info.size}`;
    }
    headers['Content-Length'] = end - start + 1;
    response.writeHead(range ? 206 : 200, headers);
    const stream = createReadStream(file, { start, end });
    stream.on('error', () => response.destroy());
    response.on('close', () => stream.destroy());
    return stream.pipe(response);
  }
  const notebookPage = /^\/(?:practice|library|sentences|word|sign-messenger)\/?$/.test(path ?? '');
  const page = pages.get(path);
  const guide = guideModules.has(path);
  const chatStyle = path === '/assets/shoko-chat.css';
  const appChunk = /^\/chunks\/[a-z0-9_-]+\.js$/i.test(path ?? '');
  const asset = /^\/assets\/(?:[a-f0-9]{16}|yuzuru-hello|cast-classmates|cast-families|learn-first-hello|learn-courtyard|learn-standing-guides|learn-walk-guides|shoko-chat-wave|messenger-family-photo|messenger-drafts\/[a-z-]+)\.(png|jpeg|webp)$/.exec(path ?? '');
  const brandMark = path === '/assets/silent-gesture-mark.svg';
  if (request.method === 'GET' && (notebookPage || page || path === '/app.js' || appChunk || guide || asset || chatStyle || brandMark)) {
    const file = notebookPage ? new URL('../public/index.html', import.meta.url)
      : page ? new URL(existsSync(bundle) ? '../public/index.html' : '../' + page, import.meta.url)
      : path === '/app.js' ? bundle
      : appChunk ? new URL('../dist' + path, import.meta.url)
      : guide ? guideSource(path)
      : path === '/assets/yuzuru-hello.png' ? new URL('../public/assets/26c7a30c19d41e2c.png', import.meta.url)
      : new URL('../public' + path, import.meta.url);
    const contentType = notebookPage || page ? 'text/html; charset=utf-8'
      : chatStyle ? 'text/css; charset=utf-8'
      : brandMark ? 'image/svg+xml'
      : asset ? 'image/' + asset[1] : javascript;
    const stream = createReadStream(file);
    stream.once('open', () => {
      response.setHeader('Content-Type', contentType);
      stream.pipe(response);
    });
    stream.on('error', () => json(response, 500, { error: 'Preview unavailable' }));
    return;
  }
  return json(response, 404, { error: 'Not found' });
}

if (process.argv[2] === 'stage') {
  await stageSite();
} else {
  const server = createServer(handleRequest);
  const port = Number(process.env.PORT || 3000);
  server.listen(port, '127.0.0.1', () => {
    console.log(`Silent Gesture: http://127.0.0.1:${server.address().port}/`);
  });
}
