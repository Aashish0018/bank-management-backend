import 'dotenv/config';
import http from 'node:http';
import { dispatch, normalizePath } from './router.js';
import { errorEnvelope, jsonResponse } from './utils/response.js';

const PORT = Number(process.env.PORT) || 3000;

const server = http.createServer(async (req, res) => {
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
