export function jsonResponse(res, statusCode, payload) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
  });
  res.end(JSON.stringify(payload));
}

export function successEnvelope(data, message = 'OK') {
  return {
    status: 'success',
    message,
    data,
  };
}

export function errorEnvelope(message, data = null) {
  return {
    status: 'error',
    message,
    data,
  };
}
