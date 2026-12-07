/** New, synthetic-only PO reconciliation. Totals never hide row differences. */
function rowsByVariant(rows) {
  const map = new Map();
  for (const row of rows) {
    const parts = [row.style, row.colour, row.size].map(value => typeof value === 'string' ? value.trim() : '');
    if (parts.some(value => !value) || !Number.isSafeInteger(row.quantity) || row.quantity < 0) {
      throw new TypeError('Enter a style, colour, size and whole quantity on every line.');
    }
    const key = JSON.stringify(parts);
    const quantity = (map.get(key)?.quantity ?? 0) + row.quantity;
    if (!Number.isSafeInteger(quantity)) throw new RangeError('Quantity is too large.');
    map.set(key, {style:parts[0], colour:parts[1], size:parts[2], quantity});
  }
  return map;
}

export function compareOrder(expected, entered) {
  if (!expected.length || !entered.length) return {status:'Needs information', differences:[]};
  const source = rowsByVariant(expected);
  const draft = rowsByVariant(entered);
  const differences = [];
  for (const key of new Set([...source.keys(), ...draft.keys()])) {
    const {style, colour, size} = source.get(key) ?? draft.get(key);
    const planned = source.get(key)?.quantity ?? 0;
    const actual = draft.get(key)?.quantity ?? 0;
    if (planned !== actual) differences.push({style,colour,size,planned,actual,difference:actual-planned});
  }
  return {status:differences.length ? 'Review differences' : 'Quantities match', differences};
}

export function compareAcknowledgment(order, acknowledgment) {
  if (!order?.orderId || !order?.revision || !order?.site || !Array.isArray(order?.rows) || !order.rows.length) return 'Needs information';
  if (!acknowledgment) return 'Not recorded';
  if (acknowledgment.orderId !== order.orderId || acknowledgment.revision !== order.revision || acknowledgment.site !== order.site ||
    !Array.isArray(acknowledgment.rows) || compareOrder(order.rows, acknowledgment.rows).status !== 'Quantities match') return 'Out of date or different scope';
  return 'Matching reference only';
}

/** A factory projection is an allowlist, not a hidden subset of a private report. */
export function factoryQuantities(rows) {
  return [...rowsByVariant(rows).values()];
}
