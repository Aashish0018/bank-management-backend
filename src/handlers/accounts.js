import {
  getAccountDetailFromQuery,
  listAccountsFromQuery,
} from '../services/accountService.js';
import { errorEnvelope, jsonResponse, successEnvelope } from '../utils/response.js';
import { getSearchParams } from '../utils/query.js';

export async function handleGetAccounts(req, res) {
  const url = req.url ?? '/';
  const params = getSearchParams(url);

  try {
    if (params.has('id')) {
      const result = await getAccountDetailFromQuery(url);
      if (!result.ok) {
        const status = result.code === 'NOT_FOUND' ? 404 : 400;
        jsonResponse(res, status, errorEnvelope(result.message, null));
        return;
      }
      jsonResponse(res, 200, successEnvelope(result.value, 'OK'));
      return;
    }

    const rows = await listAccountsFromQuery(url);
    jsonResponse(res, 200, successEnvelope(rows, 'OK'));
  } catch (err) {
    console.error(err);
    jsonResponse(res, 500, errorEnvelope(err.message ?? 'Server error', null));
  }
}
