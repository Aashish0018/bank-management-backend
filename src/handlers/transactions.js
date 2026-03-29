import { readJsonBody } from '../utils/body.js';
import {
  errorEnvelope,
  jsonResponse,
  successEnvelope,
} from '../utils/response.js';
import {
  insertTransaction,
  listTransactionsFromQuery,
  validateTransactionInput,
} from '../services/transactionService.js';

export async function handleCreateTransaction(req, res) {
  let body;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    if (err.code === 'PAYLOAD_TOO_LARGE') {
      jsonResponse(res, 413, errorEnvelope('Payload too large'));
      return;
    }
    if (err.code === 'INVALID_JSON') {
      jsonResponse(res, 400, errorEnvelope('Invalid JSON body'));
      return;
    }
    jsonResponse(res, 500, errorEnvelope('Could not read request body'));
    return;
  }

  const validation = validateTransactionInput(body);
  if (!validation.ok) {
    jsonResponse(
      res,
      400,
      errorEnvelope(validation.message, validation.data ?? null),
    );
    return;
  }

  try {
    const result = await insertTransaction(validation.value);
    if (!result.ok) {
      const status = result.message === 'Invalid account_id' ? 400 : 500;
      jsonResponse(
        res,
        status,
        errorEnvelope(result.message, result.data ?? null),
      );
      return;
    }
    jsonResponse(
      res,
      201,
      successEnvelope(result.value, 'Transaction created'),
    );
  } catch (err) {
    console.error(err);
    jsonResponse(res, 500, errorEnvelope(err.message ?? 'Server error', null));
  }
}

export async function handleListTransactions(req, res) {
  try {
    const rows = await listTransactionsFromQuery(req.url ?? '/');
    jsonResponse(res, 200, successEnvelope(rows, 'OK'));
  } catch (err) {
    console.error(err);
    jsonResponse(res, 500, errorEnvelope(err.message ?? 'Server error', null));
  }
}
