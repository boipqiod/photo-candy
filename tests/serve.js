// A static file server for the tests, and where the tests find things. VERSION picks the page: webgl or skia.
const fs = require('fs');
const http = require('http');
const path = require('path');

const TYPES = {
  html: 'text/html',
  js: 'text/javascript',
  wasm: 'application/wasm',
  json: 'application/json',
  css: 'text/css',
  woff2: 'font/woff2',
  png: 'image/png',
  jpg: 'image/jpeg',
};

exports.PAGE = path.join(__dirname, '..', process.env.VERSION || 'webgl');
exports.PHOTOS = path.join(__dirname, 'photos') + path.sep;

/* the first of the folders that has the file wins. Resolves to the port, which the system picks */
exports.serve = (folders, headers = {}, extra = {}) =>
  new Promise((ready) => {
    const server = http.createServer((q, r) => {
      const url = decodeURIComponent(q.url.split('?')[0]);
      if (extra[url]) return r.writeHead(200, { 'content-type': 'text/html' }).end(extra[url]);
      for (const folder of folders) {
        const file = path.join(folder, url.endsWith('/') ? url + 'index.html' : url);
        if (file.startsWith(folder) && fs.existsSync(file) && fs.statSync(file).isFile()) {
          r.writeHead(200, { 'content-type': TYPES[file.split('.').pop()] || 'application/octet-stream', ...headers });
          return fs.createReadStream(file).pipe(r);
        }
      }
      r.writeHead(404).end();
    });
    server.listen(0, '127.0.0.1', () => ready(server.address().port));
  });
