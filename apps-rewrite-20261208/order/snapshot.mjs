import {compareOrder, factoryQuantities} from './order.mjs';

const fixed = value => typeof value === 'string' && value.trim() ? value.trim() : null;

/** A checked practice copy freezes the source and entered quantities; it is not an approval. */
export function freezeCheck(source, entered, {id,checkedAt}={}) {
  const keys = ['orderId','revision','site'];
  if (keys.some(key=>!fixed(source?.[key])) || !fixed(id) || !fixed(checkedAt) || !Number.isFinite(Date.parse(checkedAt))) {
    throw new TypeError('Order or check details are missing.');
  }
  const original = factoryQuantities(source.rows);
  const draft = factoryQuantities(entered);
  const check = compareOrder(original,draft);
  if (check.status === 'Needs information') throw new TypeError('Both quantity lists are needed.');
  return {format:2,id,checkedAt,practice:true,orderId:source.orderId,revision:source.revision,site:source.site,original,draft};
}

export function reopenCheck(copy) {
  if (!copy || copy.format!==2 || copy.practice!==true || !Array.isArray(copy.original) || !Array.isArray(copy.draft)) throw new TypeError('This practice copy could not be opened.');
  const snapshot=freezeCheck({...copy,rows:copy.original},copy.draft,copy);
  return {...snapshot,check:compareOrder(snapshot.original,snapshot.draft)};
}

export function makePlanningReference(saved, active) {
  const snapshot=reopenCheck(saved);
  const matchingScope=active?.orderId===snapshot.orderId && active?.revision===snapshot.revision && active?.site===snapshot.site &&
    Array.isArray(active?.rows) && compareOrder(active.rows,snapshot.original).status==='Quantities match';
  if (!matchingScope) return {state:'Out of date',reference:null};
  if (snapshot.check.status!=='Quantities match') return {state:'Review differences',reference:null};
  return {state:'Draft planning reference',reference:{orderId:snapshot.orderId,revision:snapshot.revision,site:snapshot.site,rows:snapshot.draft,sourceCheckId:snapshot.id,checkedAt:snapshot.checkedAt,practice:true}};
}
