export function projectRow(row, selectFields) {
  if (!selectFields || selectFields.includes('*')) {
    return { ...row };
  }
  const out = {};
  for (const key of selectFields) {
    if (Object.prototype.hasOwnProperty.call(row, key)) {
      out[key] = row[key];
    }
  }
  return out;
}
