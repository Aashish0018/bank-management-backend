import { getDefaultUserId, getSupabase } from '../lib/supabase.js';
import {
  getSearchParams,
  parseEqFilter,
  parseSelectParam,
} from '../utils/query.js';

function maskFromFull(value) {
  if (value == null || value === '') return '**** **** **** ****';
  const digits = String(value).replace(/\D/g, '');
  const last4 = digits.slice(-4).padStart(4, '0').slice(-4);
  return `**** **** **** ${last4}`;
}

function mapListRow(internal) {
  return {
    account_name: internal.account_name,
    account_type: internal.account_type,
    balance: internal.balance,
    account_number: internal.account_number_masked,
  };
}

const DETAIL_FROM_SELECT_FIELD = {
  full_name: 'account_holder',
  account_number: 'account_number',
  ifsc_code: 'ifsc_code',
  branch: 'branch',
  account_type: 'account_type',
  status: 'status',
};

function mapDetailRow(internal) {
  return {
    account_holder: internal.full_name,
    account_number: internal.account_number_full,
    ifsc_code: internal.ifsc_code,
    branch: internal.branch,
    account_type: internal.account_type,
    status: internal.status,
  };
}

function normalizeAccountRow(row, profileFullName) {
  const full =
    row.account_number_full ?? row.account_number ?? '';
  const masked =
    row.account_number_masked ??
    (full ? maskFromFull(full) : '**** **** **** ****');
  return {
    ...row,
    balance: row.balance != null ? Number(row.balance) : 0,
    full_name: profileFullName ?? '',
    account_number_masked: masked,
    account_number_full: full,
  };
}

export async function fetchProfileFullName(userId) {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from('profiles')
    .select('full_name')
    .eq('id', userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data?.full_name ?? '';
}

export async function listAccountsFromQuery(url) {
  const userId = getDefaultUserId();
  const supabase = getSupabase();
  const { data: rows, error } = await supabase
    .from('accounts')
    .select('*')
    .eq('user_id', userId)
    .order('id', { ascending: true });
  if (error) throw new Error(error.message);

  const params = getSearchParams(url);
  const selectFields = parseSelectParam(params.get('select'));

  return (rows ?? []).map((row) => {
    const internal = normalizeAccountRow(row, null);
    const base = mapListRow(internal);
    if (selectFields.includes('*')) {
      return { ...base };
    }
    const out = {};
    for (const f of selectFields) {
      if (Object.prototype.hasOwnProperty.call(base, f)) {
        out[f] = base[f];
      }
    }
    return out;
  });
}

export async function getAccountDetailFromQuery(url) {
  const params = getSearchParams(url);
  const id = parseEqFilter(params.get('id'));
  if (!id) {
    return { ok: false, code: 'MISSING_ID', message: 'Missing or invalid id filter' };
  }

  const userId = getDefaultUserId();
  const supabase = getSupabase();
  const { data: row, error } = await supabase
    .from('accounts')
    .select('*')
    .eq('id', id)
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!row) {
    return { ok: false, code: 'NOT_FOUND', message: 'Account not found' };
  }

  const fullName = await fetchProfileFullName(row.user_id);
  const internal = normalizeAccountRow(row, fullName);
  const detail = mapDetailRow(internal);
  const selectFields = parseSelectParam(params.get('select'));

  if (selectFields.includes('*') || selectFields.length === 0) {
    return { ok: true, value: { ...detail } };
  }

  const out = {};
  for (const f of selectFields) {
    const key = DETAIL_FROM_SELECT_FIELD[f];
    if (key && Object.prototype.hasOwnProperty.call(detail, key)) {
      out[key] = detail[key];
    }
  }

  return { ok: true, value: out };
}
