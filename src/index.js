import 'dotenv/config';
import http from 'node:http';
import { dispatch, normalizePath } from './router.js';
import { errorEnvelope, jsonResponse } from './utils/response.js';

const PORT = Number(process.env.PORT) || 3000;
const ALLOWED_ORIGINS = process.env.ALLOWED_ORIGINS?.split(',') || [
  'http://localhost:5173',
  'http://localhost:3000',
];

function setCorsHeaders(req, res) {
  const origin = req.headers.origin;
  
  if (ALLOWED_ORIGINS.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  } else if (ALLOWED_ORIGINS.includes('*')) {
    res.setHeader('Access-Control-Allow-Origin', '*');
  }

  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Max-Age', '86400');
}

const server = http.createServer(async (req, res) => {
  setCorsHeaders(req, res);

  // Handle preflight requests
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if ((req.method ?? 'GET') === 'GET' && normalizePath(req.url) === '/health') {
    jsonResponse(res, 200, {
      status: 'success',
      message: 'OK',
      data: { status: 'ok' },
    });
    return;
  }

  const handled = await dispatch(req, res);
  if (handled) return;

  jsonResponse(res, 404, errorEnvelope('Not found', null));
});

server.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
