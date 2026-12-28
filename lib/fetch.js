import https from 'node:https';
import http from 'node:http';

/**
 * Zero-dep HTTP(S) fetcher with redirect following.
 * Returns { statusCode, headers, body: Buffer }.
 *
 * `timeout` limits how long the connection may be idle. `maxDuration` limits
 * the whole request including redirects: a server that sends one byte at a time
 * is never idle.
 */
export function fetch(url, { maxRedirects = 5, maxSize = 50 * 1024 * 1024, timeout = 30_000, maxDuration = 300_000, deadline = Date.now() + maxDuration } = {}) {
  return new Promise((resolve, reject) => {
    const protocol = url.startsWith('https') ? https : http;
    let settled = false;
    let timer = null;

    const done = (fn, val) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      fn(val);
    };

    const req = protocol.get(url, { timeout }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        if (maxRedirects <= 0) {
          return done(reject, new Error(`Too many redirects for ${url}`));
        }
        let target;
        try {
          target = new URL(res.headers.location, url);
        } catch {
          return done(reject, new Error(`Invalid redirect URL "${res.headers.location}" from ${url}`));
        }
        if (target.protocol !== 'https:' && target.protocol !== 'http:') {
          return done(reject, new Error(`Refusing non-HTTP redirect to ${target.href}`));
        }
        if (protocol === https && target.protocol === 'http:') {
          return done(reject, new Error(`Refusing redirect from HTTPS to HTTP: ${target.href}`));
        }
        return fetch(target.href, { maxRedirects: maxRedirects - 1, maxSize, timeout, maxDuration, deadline }).then(
          (val) => done(resolve, val),
          (err) => done(reject, err),
        );
      }

      const contentLength = Number.parseInt(res.headers['content-length'], 10);
      if (!Number.isNaN(contentLength) && contentLength > maxSize) {
        res.resume();
        return done(reject, new Error(`Response too large: ${contentLength} bytes (limit ${maxSize})`));
      }

      const chunks = [];
      let totalSize = 0;

      res.on('data', (chunk) => {
        totalSize += chunk.length;
        if (totalSize > maxSize) {
          res.destroy();
          return done(reject, new Error(`Response exceeded size limit of ${maxSize} bytes`));
        }
        chunks.push(chunk);
      });

      res.on('end', () => {
        done(resolve, {
          statusCode: res.statusCode,
          headers: res.headers,
          body: Buffer.concat(chunks),
        });
      });

      res.on('error', (err) => done(reject, err));
    });

    timer = setTimeout(() => {
      done(reject, new Error(`Request took longer than ${maxDuration}ms: ${url}`));
      req.destroy();
    }, Math.max(0, deadline - Date.now()));

    req.on('timeout', () => {
      req.destroy();
      done(reject, new Error(`Request timed out after ${timeout}ms: ${url}`));
    });

    req.on('error', (err) => done(reject, err));
  });
}
