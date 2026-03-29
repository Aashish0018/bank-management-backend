import { getDefaultUserId, getSupabase } from '../lib/supabase.js';
import {
  parseLimitParam,
  parseOrderParam,
  parseSelectParam,
  getSearchParams,
} from '../utils/query.js';
import { projectRow } from '../utils/project.js';

function normalizeTransactionRow(row) {
  if (!row) return row;
  return {
    ...row,
    amount: row.amount != null ? Number(row.amount) : row.amount,
  };
}

const TYPE_SET = new Set(['expense', 'income']);

export function validateTransactionInput(body) {
  if (!body || typeof body !== 'object') {
    return { ok: false, message: 'Request body must be a JSON object' };
  }

  const { account_id, description, amount, category, type } = body;
  const missing = [];
  if (account_id == null || String(account_id).trim() === '') missing.push('account_id');
  if (description == null || String(description).trim() === '') missing.push('description');
  if (amount === undefined || amount === null || amount === '') missing.push('amount');
  if (category == null || String(category).trim() === '') missing.push('category');
  if (type == null || String(type).trim() === '') missing.push('type');

  if (missing.length > 0) {
    return {
      ok: false,
      message: 'Validation failed',
      data: { fields: missing },
    };
  }

  const numAmount = Number(amount);
  if (!Number.isFinite(numAmount)) {
    return {
      ok: false,
      message: 'Validation failed',
      data: { fields: ['amount'], reason: 'amount must be a number' },
    };
  }

  const typeNorm = String(type).trim().toLowerCase();
  if (!TYPE_SET.has(typeNorm)) {
    return {
      ok: false,
      message: 'Validation failed',
      data: {
        fields: ['type'],
        reason: 'type must be "expense" or "income"',
      },
    };
  }

  return {
    ok: true,
    value: {
      account_id: String(account_id).trim(),
      description: String(description).trim(),
      amount: numAmount,
      category: String(category).trim(),
      type: typeNorm,
    },
  };
}

export async function insertTransaction(input) {
  const userId = getDefaultUserId();
  const supabase = getSupabase();

  const { data: acc, error: accErr } = await supabase
    .from('accounts')
    .select('id, balance')
    .eq('id', input.account_id)
    .eq('user_id', userId)
    .maybeSingle();
  if (accErr) throw new Error(accErr.message);
  if (!acc) {
    return {
      ok: false,
      message: 'Invalid account_id',
      data: null,
    };
  }

  const { data, error } = await supabase
    .from('transactions')
    .insert({
      user_id: userId,
      account_id: input.account_id,
      description: input.description,
      amount: input.amount,
      category: input.category,
      type: input.type,
    })
    .select()
    .single();

  if (error) {
    return {
      ok: false,
      message: error.message,
      data: { code: error.code, details: error.details },
    };
  }

  const delta = input.type === 'income' ? input.amount : -input.amount;
  const currentBal = Number(acc.balance ?? 0);
  const nextBal = currentBal + delta;

  const { error: balanceErr } = await supabase
    .from('accounts')
    .update({ balance: nextBal })
    .eq('id', input.account_id)
    .eq('user_id', userId);

  if (balanceErr) {
    await supabase.from('transactions').delete().eq('id', data.id);
    return {
      ok: false,
      message: `Transaction rolled back: could not update account balance (${balanceErr.message})`,
      data: { code: balanceErr.code },
    };
  }

  return { ok: true, value: normalizeTransactionRow(data) };
}

export async function listTransactionsFromQuery(url) {
  const userId = getDefaultUserId();
  const params = getSearchParams(url);
  const selectFields = parseSelectParam(params.get('select'));
  const { field, ascending } = parseOrderParam(params.get('order'));
  const limit = parseLimitParam(params.get('limit'), 100, 500);

  const selectClause = selectFields.includes('*')
    ? '*'
    : selectFields.join(',');

  const supabase = getSupabase();
  let query = supabase
    .from('transactions')
    .select(selectClause)
    .eq('user_id', userId)
    .order(field, { ascending, nullsFirst: false })
    .limit(limit);

  const { data: rows, error } = await query;
  if (error) throw new Error(error.message);

  return (rows ?? []).map((row) =>
    normalizeTransactionRow(projectRow(row, selectFields)),
  );
}
