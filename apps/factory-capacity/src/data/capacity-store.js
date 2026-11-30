/**
 * Browser adapter for Capacity Booking. An account-scoped IndexedDB record is
 * serialized in read/write transactions across same-origin tabs. Storage and
 * import failures never replace the current view with an uncommitted record.
 */
(function expose(root) {
  'use strict';
  class CapacityStore {
    static maxBytes = 8 * 1024 * 1024;
    constructor(ledger, owner, indexed = root.indexedDB) {
      this.ledger = ledger;
      this.owner = owner.trim().toLowerCase();
      this.indexed = indexed;
      this.connection = null;
    }
    /** Open the single object store; blocked/failed opens can be retried. */
    open() {
      if (this.connection) return this.connection;
      const attempt = new Promise((resolve, reject) => {
        if (!this.indexed) { reject(new Error('saveError')); return; }
        const request = this.indexed.open('vesa-factory-capacity-v1', 1);
        let blocked = false;
        request.onupgradeneeded = () => request.result.createObjectStore('ledgers');
        request.onblocked = () => { blocked = true; reject(new Error('saveError')); };
        request.onerror = () => reject(new Error('saveError'));
        request.onsuccess = () => {
          const db = request.result;
          if (blocked) { db.close(); return; }
          db.onversionchange = () => { db.close(); this.connection = null; };
          resolve(db);
        };
      });
      this.connection = attempt.catch(error => { this.connection = null; throw error; });
      return this.connection;
    }
    /**
     * Read or update the latest snapshot. No asynchronous work is allowed in an
     * update transform: the get/check/put must share one atomic transaction.
     */
    async run(update) {
      const db = await this.open();
      return new Promise((resolve, reject) => {
        const tx = db.transaction('ledgers', update ? 'readwrite' : 'readonly');
        const records = tx.objectStore('ledgers');
        const request = records.get(this.owner);
        let output, failure;
        tx.oncomplete = () => resolve(output);
        tx.onabort = () => reject(failure || new Error('saveError'));
        request.onsuccess = () => {
          try {
            const latest = this.ledger.validate(request.result ?? this.ledger.blank());
            output = update ? this.ledger.validate(update(latest)) : latest;
            if (update) records.put(output, this.owner);
          } catch (error) { failure = error; tx.abort(); }
        };
      });
    }
    /**
     * Restore only nonconflicting factory/weeks. Existing entries stay intact;
     * collisions fail the whole import, including otherwise-valid weeks.
     */
    merge(latest, incoming) {
      this.ledger.validate(incoming);
      const next = structuredClone(latest);
      for (const week of incoming.weeks) {
        if (this.ledger.find(next, week.factory, week.start)) this.ledger.fail('copyConflict');
        next.weeks.push(structuredClone(week));
      }
      return this.ledger.validate(next);
    }
    async import(file) {
      if (file.size > CapacityStore.maxBytes) this.ledger.fail('badCopy');
      let incoming;
      try { incoming = this.ledger.validate(JSON.parse(await file.text())); }
      catch { this.ledger.fail('badCopy'); }
      return this.run(state => this.merge(state, incoming));
    }
  }
  root.VesaCapacityStore = CapacityStore;
})(globalThis);
