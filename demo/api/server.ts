import { createReadStream } from 'node:fs';
import { access } from 'node:fs/promises';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { extname, resolve } from 'node:path';

const DEFAULT_HOST = '127.0.0.1';
const DEFAULT_PORT = 4173;
const staticRoot = resolve(process.cwd(), 'demo/shop/dist');

export interface DemoMetrics {
  apiRequests: number;
  byPath: Record<string, number>;
}

export interface DemoServer extends Server {
  metrics: DemoMetrics;
}

export function createDemoServer(): DemoServer {
  const server = createServer((request, response) => {
    void handleRequest(request, response, server.metrics).catch((error: unknown) => {
      console.error(error);
      sendJson(response, 500, { error: 'Demo server error' });
    });
  }) as DemoServer;
  server.metrics = createMetrics();
  return server;
}

export async function startDemoServer(
  port = Number(process.env.PORT ?? DEFAULT_PORT),
  host = process.env.HOST ?? DEFAULT_HOST,
): Promise<DemoServer> {
  const server = createDemoServer();

  await new Promise<void>((resolveListen, rejectListen) => {
    server.once('error', rejectListen);
    server.listen(port, host, resolveListen);
  });

  return server;
}

export function getDemoMetrics(server: DemoServer): DemoMetrics {
  return {
    apiRequests: server.metrics.apiRequests,
    byPath: { ...server.metrics.byPath },
  };
}

export function resetDemoMetrics(server: DemoServer): void {
  server.metrics = createMetrics();
}

async function handleRequest(
  request: IncomingMessage,
  response: ServerResponse,
  metrics: DemoMetrics,
): Promise<void> {
  const requestUrl = new URL(request.url ?? '/', `http://${request.headers.host ?? DEFAULT_HOST}`);

  if (request.method === 'GET' && requestUrl.pathname === '/__demo/metrics') {
    sendJson(response, 200, metrics);
    return;
  }

  if (request.method === 'POST' && requestUrl.pathname === '/__demo/reset') {
    metrics.apiRequests = 0;
    metrics.byPath = {};
    sendJson(response, 200, metrics);
    return;
  }

  if (requestUrl.pathname.startsWith('/api/')) {
    metrics.apiRequests += 1;
    metrics.byPath[requestUrl.pathname] = (metrics.byPath[requestUrl.pathname] ?? 0) + 1;
    await handleApiRequest(request, response, requestUrl.pathname);
    return;
  }

  if (requestUrl.pathname === '/analytics/collect') {
    await consumeBody(request);
    response.writeHead(204).end();
    return;
  }

  await serveStaticFile(requestUrl.pathname, response);
}

function createMetrics(): DemoMetrics {
  return { apiRequests: 0, byPath: {} };
}

async function handleApiRequest(
  request: IncomingMessage,
  response: ServerResponse,
  pathname: string,
): Promise<void> {
  if (request.method === 'GET' && pathname === '/api/profile') {
    sendJson(response, 200, { name: 'Alex Morgan', email: 'alex@example.test' });
    return;
  }

  if (request.method === 'GET' && pathname === '/api/cart') {
    sendJson(response, 200, {
      items: [
        { name: 'Canvas Weekender', quantity: 1, price: 84 },
        { name: 'Wool Travel Blanket', quantity: 1, price: 48 },
      ],
      total: 132,
    });
    return;
  }

  if (request.method === 'GET' && pathname === '/api/recommendations') {
    sendJson(response, 200, {
      items: [
        { name: 'Leather Passport Case', price: 32 },
        { name: 'Field Notes Set', price: 14 },
      ],
    });
    return;
  }

  if (request.method === 'GET' && pathname === '/api/address') {
    sendJson(response, 200, { line1: '14 Cedar Street', city: 'Portland, OR' });
    return;
  }

  if (request.method === 'POST' && pathname === '/api/checkout') {
    await consumeBody(request);
    sendJson(response, 200, { orderId: 'order-demo-98127', status: 'confirmed' });
    return;
  }

  sendJson(response, 404, { error: 'Not found' });
}

async function serveStaticFile(pathname: string, response: ServerResponse): Promise<void> {
  const relativePath = pathname === '/' ? 'index.html' : decodeURIComponent(pathname).replace(/^\/+/, '');
  const filePath = resolve(staticRoot, relativePath);

  if (!filePath.startsWith(staticRoot)) {
    sendJson(response, 404, { error: 'Not found' });
    return;
  }

  try {
    await access(filePath);
    response.writeHead(200, { 'content-type': contentType(filePath) });
    createReadStream(filePath).pipe(response);
  } catch {
    sendJson(response, 404, { error: 'Not found' });
  }
}

function contentType(filePath: string): string {
  switch (extname(filePath).toLowerCase()) {
    case '.html': return 'text/html; charset=utf-8';
    case '.js': return 'text/javascript; charset=utf-8';
    case '.css': return 'text/css; charset=utf-8';
    case '.svg': return 'image/svg+xml';
    case '.json': return 'application/json; charset=utf-8';
    default: return 'application/octet-stream';
  }
}

async function consumeBody(request: IncomingMessage): Promise<void> {
  await new Promise<void>((resolveBody) => {
    request.on('end', resolveBody);
    request.resume();
  });
}

function sendJson(response: ServerResponse, status: number, body: unknown): void {
  const payload = JSON.stringify(body);
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(payload),
  });
  response.end(payload);
}

if (require.main === module) {
  const port = Number(process.env.PORT ?? DEFAULT_PORT);
  const host = process.env.HOST ?? DEFAULT_HOST;

  void startDemoServer(port, host).then(() => {
    console.log(`Demo shop listening on http://${host}:${port}`);
  });
}
