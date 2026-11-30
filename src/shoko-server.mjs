import { createServer } from 'node:http';
import { createReadStream, existsSync } from 'node:fs';
import { stat } from 'node:fs/promises';

const pages = new Map([
  ['/', 'legacy/silent-gesture-preview.html'],
  ['/silent-gesture-preview.html', 'legacy/silent-gesture-preview.html'],
  ['/learn', 'legacy/silent-gesture-learn.html'],
  ['/silent-gesture-learn.html', 'legacy/silent-gesture-learn.html'],
]);
const bundle = new URL('../dist/app.js', import.meta.url);
const guideModules = new Set(['/shoko-guide.mjs', '/shoko-site-guide.mjs', '/sign-library.mjs', '/sign-examples.mjs', '/browse-vocabulary.mjs', '/conversation-scenes.mjs']);

function json(response, status, data) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  response.end(JSON.stringify(data));
}

const server = createServer(async (request, response) => {
  const requestedPath = request.url?.split('?')[0];
  // Legacy pages share the same relative artwork URLs on disk and in the preview.
  const path = requestedPath?.startsWith('/public/assets/') ? requestedPath.slice('/public'.length) : requestedPath;
  const video = /^\/media\/[a-z0-9_-]+\.(mp4|webm)$/i.exec(path ?? '');
  if (request.method === 'GET' && video) {
    const file = new URL('../public' + path, import.meta.url);
    const info = await stat(file).catch(() => null);
    if (!info?.isFile() || !info.size) return json(response, 404, { error: 'Recording unavailable' });
    const headers = { 'Content-Type': 'video/' + video[1].toLowerCase(), 'Accept-Ranges': 'bytes' };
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
  const notebookPage = /^\/(?:practice|library|sentences|word)\/?$/.test(path ?? '');
  const page = pages.get(path);
  const guide = guideModules.has(path);
  const chatStyle = path === '/assets/shoko-chat.css';
  const asset = /^\/assets\/(?:[a-f0-9]{16}|yuzuru-hello|cast-classmates|cast-families|learn-first-hello|learn-courtyard|learn-standing-guides|learn-walk-guides|shoko-chat-wave)\.(png|jpeg|webp)$/.exec(path ?? '');
  const brandMark = path === '/assets/silent-gesture-mark.svg';
  if (request.method === 'GET' && (notebookPage || page || path === '/app.js' || guide || asset || chatStyle || brandMark)) {
    const file = notebookPage ? new URL('../public/index.html', import.meta.url)
      : page ? new URL(existsSync(bundle) ? '../public/index.html' : '../' + page, import.meta.url)
      : path === '/app.js' ? bundle
      : guide ? new URL('.' + path, import.meta.url)
      : path === '/assets/yuzuru-hello.png' ? new URL('../public/assets/26c7a30c19d41e2c.png', import.meta.url)
      : new URL('../public' + path, import.meta.url);
    const contentType = notebookPage || page ? 'text/html; charset=utf-8'
      : chatStyle ? 'text/css; charset=utf-8'
      : brandMark ? 'image/svg+xml'
      : asset ? 'image/' + asset[1] : 'text/javascript; charset=utf-8';
    const stream = createReadStream(file);
    stream.once('open', () => {
      response.setHeader('Content-Type', contentType);
      stream.pipe(response);
    });
    stream.on('error', () => json(response, 500, { error: 'Preview unavailable' }));
    return;
  }
  return json(response, 404, { error: 'Not found' });
});

const port = Number(process.env.PORT || 3000);
server.listen(port, '127.0.0.1', () => {
  console.log(`Silent Gesture: http://127.0.0.1:${server.address().port}/`);
});
