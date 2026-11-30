/**
 * Factory Capacity Booking domain: canonical factory/week records, reported
 * quantities, and PO reservation states. This layer knows neither the DOM nor
 * storage; calls return a new snapshot or a fixed error key. No factory, buyer,
 * or other VESA app is contacted and evidence is a user-recorded internal fact.
 */
(function expose(root) {
  'use strict';
  class CapacityLedger {
    static version = 1;
    static limit = 100000000;
    static blank() { return {version: 1, weeks: []}; }
    static fail(key, amount = 0) { throw Object.assign(new Error(key), {amount}); }
    static key(value) { return value.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase(); }
    static text(value, limit, min = 1) {
      return typeof value === 'string' && value.trim().length >= min && value.length <= limit && !/[\u0000-\u001f\u007f]/.test(value);
    }
    static date(value) {
      if (typeof value !== 'string' || !/^20\d{2}-\d{2}-\d{2}$/.test(value)) return false;
      const date = new Date(value + 'T00:00:00Z');
      return Number.isFinite(+date) && date.toISOString().slice(0, 10) === value;
    }
    static monday(value) { return this.date(value) && new Date(value + 'T00:00:00Z').getUTCDay() === 1; }
    /** Format the operator's local calendar date, not the UTC clock date. */
    static localDate(today = new Date()) {
      return [today.getFullYear(), String(today.getMonth()+1).padStart(2,'0'), String(today.getDate()).padStart(2,'0')].join('-');
    }
    /** Resolve the Monday of the local calendar week without UTC/DST day drift. */
    static weekStart(today = new Date()) {
      const day = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));
      day.setUTCDate(day.getUTCDate() - (day.getUTCDay() + 6) % 7);
      return day.toISOString().slice(0, 10);
    }
    static quantity(value, min) { return Number.isSafeInteger(value) && value >= min && value <= this.limit; }
    static evidenceKnown(week) { return week.confirmed === true && week.evidenceDate <= this.localDate(); }
    static find(state, factory, start) {
      return state.weeks.find(w => this.key(w.factory) === this.key(factory) && w.start === start);
    }
    /**
     * Compute integer availability in pieces. Holds are not factory commitments
     * but reserve planning capacity; unknown capacity never becomes numeric zero.
     * A selected PO can be excluded to test a status or quantity correction.
     */
    static summarize(week, except = '') {
      const totals = {booked: 0, held: 0, remaining: null, shortage: null};
      for (const row of week.bookings) {
        if (this.key(row.po) === except) continue;
        if (row.status === 'booked') totals.booked += row.quantity;
        if (row.status === 'held') totals.held += row.quantity;
      }
      if (this.evidenceKnown(week)) {
        totals.remaining = week.capacity - totals.booked - totals.held;
        totals.shortage = Math.max(0, -totals.remaining);
      }
      return totals;
    }
    /** Reject corrupt or oversized portable/browser snapshots before any write. */
    static validate(state) {
      if (state?.version !== this.version || !Array.isArray(state.weeks) || state.weeks.length > 500) this.fail('badCopy');
      const weekKeys = new Set();
      for (const w of state.weeks) {
        if (!w || !this.text(w.factory, 100) || !this.monday(w.start) || !Array.isArray(w.bookings) || w.bookings.length > 800 ||
          typeof w.confirmed !== 'boolean' || !this.text(w.source, 180, 0) ||
          (w.capacity !== null && !this.quantity(w.capacity, 0)) || (w.evidenceDate !== '' && !this.date(w.evidenceDate)) ||
          (w.confirmed && (w.capacity === null || !w.evidenceDate || !w.source.trim()))) this.fail('badCopy');
        const weekKey = this.key(w.factory) + '|' + w.start;
        if (weekKeys.has(weekKey)) this.fail('badCopy');
        weekKeys.add(weekKey);
        const poKeys = new Set();
        for (const row of w.bookings) {
          if (!row || !this.text(row.po, 100) || !this.quantity(row.quantity, 1) || !['held','booked','cancelled'].includes(row.status) || !this.date(row.updated)) this.fail('badCopy');
          const key = this.key(row.po);
          if (poKeys.has(key)) this.fail('badCopy');
          poKeys.add(key);
        }
      }
      return state;
    }
    /**
     * Record or correct source evidence. Editing a factory/week never rewrites
     * existing PO reservations; reduced evidence can reveal a real shortage.
     */
    static setEvidence(state, fields) {
      const {factory, start, capacity, source, evidenceDate, confirmed} = fields;
      if (!this.text(factory, 100)) this.fail('factoryError');
      if (!this.monday(start)) this.fail('weekError');
      if (capacity !== null && !this.quantity(capacity, 0)) this.fail('quantityError');
      if (!this.text(source, 180, 0) || (evidenceDate && (!this.date(evidenceDate) || evidenceDate > this.localDate()))) this.fail('evidenceError');
      if (confirmed && (capacity === null || !evidenceDate || !source.trim())) this.fail('evidenceError');
      const next = structuredClone(state);
      const previous = this.find(next, factory, start);
      const value = {factory: previous?.factory || factory.trim(), start, capacity, source: source.trim(), evidenceDate, confirmed: confirmed === true};
      if (previous) Object.assign(previous, value);
      else next.weeks.push({...value, bookings: []});
      return this.validate(next);
    }
    /**
     * Save a PO hold/confirmation or cancel an existing entry. Updating a PO
     * reserves its new total only once. Confirmation fails without verified
     * local evidence and sufficient balance; the previous record is unchanged.
     */
    static setBooking(state, {factory, start, po, quantity, status}, today = this.localDate()) {
      if (!this.text(po,100)) this.fail('poError');
      if (!['booked','held','cancelled'].includes(status)) this.fail('bookingError');
      const next = structuredClone(state);
      const week = this.find(next, factory, start);
      if (!week) this.fail('missingWeek');
      const key = this.key(po);
      const previous = week.bookings.find(row => this.key(row.po) === key);
      if (status === 'cancelled' && (!previous || previous.status === 'cancelled')) this.fail('bookingError');
      const amount = status === 'cancelled' ? previous.quantity : quantity;
      if (!this.quantity(amount, 1)) this.fail('quantityError');
      if (status === 'booked') {
        const {remaining} = this.summarize(week, key);
        if (remaining === null) this.fail('unknownError');
        if (remaining < amount) this.fail('shortError', amount - remaining);
      }
      const row = {po: previous?.po || po.trim(), quantity: amount, status, updated: today};
      if (previous) Object.assign(previous, row);
      else week.bookings.push(row);
      return this.validate(next);
    }
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = CapacityLedger;
  else root.VesaCapacityLedger = CapacityLedger;
})(globalThis);
