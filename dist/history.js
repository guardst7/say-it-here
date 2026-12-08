export const HISTORY_DB = 'say-it-here.history';
const STORE = 'events';

export function openHistory(indexedDB = globalThis.indexedDB) {
  return new Promise((resolve, reject) => {
    if (!indexedDB) return reject(new Error('History storage is unavailable.'));
    const request = indexedDB.open(HISTORY_DB, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('History storage could not be opened.'));
  });
}

async function run(mode, callback) {
  const db = await openHistory();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE, mode);
    const result = callback(transaction.objectStore(STORE));
    transaction.oncomplete = () => { db.close(); resolve(result?.result); };
    transaction.onerror = transaction.onabort = () => { db.close(); reject(transaction.error ?? new Error('History storage failed.')); };
  });
}

export function recordHistory(text, action, timestamp = new Date().toISOString()) {
  const event = { id: globalThis.crypto.randomUUID(), text, timestamp, action };
  return run('readwrite', (store) => store.add(event)).then(() => event);
}
export function readHistory() { return run('readonly', (store) => store.getAll()); }
export function deleteHistory(id) { return run('readwrite', (store) => store.delete(id)); }
export function clearHistory() { return run('readwrite', (store) => store.clear()); }

function localDayStart(date) { return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime(); }
function shiftLocalDay(date, days) { return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days).getTime(); }

export function filterHistory(records, { query = '', range = 'all', start = '', end = '', now = new Date() } = {}) {
  const needle = query.toLocaleLowerCase();
  let lower = -Infinity;
  let upper = Infinity;
  const today = localDayStart(now);
  if (range === 'today') { lower = today; upper = shiftLocalDay(now, 1); }
  if (range === '7' || range === '30') { lower = shiftLocalDay(now, 1 - Number(range)); upper = shiftLocalDay(now, 1); }
  if (range === 'custom') {
    if (start) lower = localDayStart(new Date(start + 'T00:00:00'));
    if (end) upper = shiftLocalDay(new Date(end + 'T00:00:00'), 1);
  }
  return records.filter((entry) => {
    const time = new Date(entry.timestamp).getTime();
    return entry.text.toLocaleLowerCase().includes(needle) && time >= lower && time < upper;
  }).sort((a, b) => b.timestamp.localeCompare(a.timestamp));
}

export function uniqueHistory(records) {
  const groups = new Map();
  for (const record of records) {
    const current = groups.get(record.text);
    if (current) {
      current.count += 1;
      if (record.timestamp > current.timestamp) current.timestamp = record.timestamp;
    }
    else groups.set(record.text, { text: record.text, count: 1, timestamp: record.timestamp });
  }
  return [...groups.values()].sort((a, b) => b.timestamp.localeCompare(a.timestamp));
}
