import { handleGetAccounts } from './handlers/accounts.js';
import {
  handleCreateTransaction,
  handleListTransactions,
} from './handlers/transactions.js';

export function normalizePath(url) {
  try {
    const pathname = new URL(url, 'http://localhost').pathname;
    return pathname.replace(/\/+$/, '') || '/';
  } catch {
    return '/';
  }
}

export async function dispatch(req, res) {
  const method = req.method ?? 'GET';
  const path = normalizePath(req.url ?? '/');

  if (method === 'GET' && path === '/transactions') {
    await handleListTransactions(req, res);
    return true;
  }

  if (method === 'POST' && path === '/transactions') {
    await handleCreateTransaction(req, res);
    return true;
  }

  if (method === 'GET' && path === '/accounts') {
    await handleGetAccounts(req, res);
    return true;
  }

  return false;
}
