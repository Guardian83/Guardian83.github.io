import { createServer } from 'node:http';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { createApp } from './app.js';

const origin = process.env.PUBLIC_ORIGIN;
if (process.env.NODE_ENV === 'production' && !/^https:\/\/[^/]+$/.test(origin || '')) {
  throw new Error('Production requires PUBLIC_ORIGIN set to the HTTPS origin, with no trailing slash.');
}
const app = createApp();
const server = createServer(async (req, res) => {
  try {
    let url = origin || 'http://' + (req.headers.host || 'localhost');
    if (!req.url?.startsWith('/') || req.url.startsWith('//')) {
      res.writeHead(400).end('Invalid request path');
      return;
    }
    url += req.url;
    const headers = new Headers();
    for (let i = 0; i < req.rawHeaders.length; i += 2)
      headers.append(req.rawHeaders[i], req.rawHeaders[i + 1]);
    const options = { method: req.method, headers };
    if (!['GET', 'HEAD'].includes(req.method)) {
      options.body = Readable.toWeb(req);
      options.duplex = 'half';
    }
    const response = await app(new Request(url, options), req.socket.remoteAddress || 'local');
    for (const [key, value] of response.headers) if (key !== 'set-cookie') res.setHeader(key, value);
    const cookies = response.headers.getSetCookie();
    if (cookies.length) res.setHeader('set-cookie', cookies);
    res.statusCode = response.status;
    if (!response.body) res.end();
    else await pipeline(Readable.fromWeb(response.body), res);
  } catch (error) {
    if (!res.headersSent) res.writeHead(500).end('Internal server error');
    if (!['ERR_STREAM_PREMATURE_CLOSE', 'ECONNRESET'].includes(error.code)) console.error(error);
  }
});
server.requestTimeout = 60_000;
server.headersTimeout = 15_000;
server.maxHeadersCount = 100;
server.listen(Number(process.env.PORT ?? 3000), process.env.HOST ?? '127.0.0.1', () => {
  console.log(
    'Competition site: ' +
      (origin || 'http://' + server.address().address + ':' + server.address().port),
  );
});
