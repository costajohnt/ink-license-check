import { after, before, describe, it, mock } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import https from 'node:https';
import { PassThrough } from 'node:stream';
import { fetch } from '../lib/fetch.js';

describe('fetch', () => {
  let server;
  let base;

  before(async () => {
    const routes = {
      '/ok': (res) => res.end('ok'),
      '/redirect': (res) => res.writeHead(302, { location: '/ok' }).end(),
      '/drip'(res) {
        const timer = setInterval(() => res.write('.'), 20);
        res.on('close', () => clearInterval(timer));
      },
      '/slow-redirect': (res) => setTimeout(() => res.writeHead(302, { location: '/slow-redirect' }).end(), 200),
    };
    server = http.createServer((req, res) => routes[req.url](res));
    await new Promise((resolve) => {
      server.listen(0, '127.0.0.1', resolve);
    });
    base = `http://127.0.0.1:${server.address().port}`;
  });

  after(() => {
    server.closeAllConnections();
    server.close();
  });

  it('returns the body and follows redirects', async () => {
    const { statusCode, body } = await fetch(`${base}/redirect`);
    assert.equal(statusCode, 200);
    assert.equal(body.toString(), 'ok');
  });

  it('stops a response that never goes idle but never ends', { timeout: 10_000 }, async () => {
    await assert.rejects(fetch(`${base}/drip`, { maxDuration: 300 }), /took longer than 300ms/);
  });

  it('counts redirects toward the same time limit', { timeout: 10_000 }, async () => {
    await assert.rejects(fetch(`${base}/slow-redirect`, { maxRedirects: 5, maxDuration: 500 }), /took longer than 500ms/);
  });

  it('refuses a redirect from HTTPS to HTTP', async () => {
    const get = mock.method(https, 'get', (url, options, callback) => {
      const res = new PassThrough();
      res.statusCode = 302;
      res.headers = { location: `${base}/ok` };
      setImmediate(() => callback(res));
      return new PassThrough();
    });
    try {
      await assert.rejects(fetch('https://registry.example/x'), /Refusing redirect from HTTPS to HTTP/);
    } finally {
      get.mock.restore();
    }
  });
});
