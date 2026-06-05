// Persistence layer — IndexedDB.
// Stores sheets (including their source PNG blob) and edit state so that
// a page refresh / crash / accidental close does NOT lose work.

(function (global) {
  const DB_NAME = 'stamon_db';
  const DB_VERSION = 1;
  const STORE = 'sheets';

  let dbPromise = null;
  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE)) {
          db.createObjectStore(STORE, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return dbPromise;
  }

  async function withStore(mode, fn) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const store = tx.objectStore(STORE);
      const result = fn(store);
      tx.oncomplete = () => resolve(result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  }

  // Serialize a sheet's source <canvas> to a PNG blob (so we can persist it).
  function canvasToBlob(canvas) {
    return new Promise((resolve) => canvas.toBlob((b) => resolve(b), 'image/png'));
  }

  // Convert stored Blob back to a canvas (returns a Promise<HTMLCanvasElement>)
  function blobToCanvas(blob) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = img.width; c.height = img.height;
        c.getContext('2d').drawImage(img, 0, 0);
        URL.revokeObjectURL(url);
        resolve(c);
      };
      img.onerror = (e) => { URL.revokeObjectURL(url); reject(e); };
      img.src = url;
    });
  }

  async function saveSheet(sheet) {
    const blob = sheet._sourceBlob || await canvasToBlob(sheet.source);
    sheet._sourceBlob = blob; // cache so we don't re-encode every save
    const record = {
      id: sheet.id,
      name: sheet.name,
      animation: sheet.animation || '',
      cols: sheet.cols,
      rows: sheet.rows,
      frameW: sheet.frameW,
      frameH: sheet.frameH,
      sourceScale: sheet.sourceScale != null ? sheet.sourceScale : 1,
      sourceOffsetX: sheet.sourceOffsetX || 0,
      sourceOffsetY: sheet.sourceOffsetY || 0,
      bg: sheet.bg,
      frames: sheet.frames,
      sourceBlob: blob,
      order: sheet._order || 0,
      updatedAt: Date.now(),
    };
    await withStore('readwrite', (store) => store.put(record));
  }

  async function saveAll(sheets) {
    // Save in parallel-but-bounded
    for (let i = 0; i < sheets.length; i++) {
      sheets[i]._order = i;
      await saveSheet(sheets[i]);
    }
  }

  async function loadAll() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly');
      const store = tx.objectStore(STORE);
      const req = store.getAll();
      req.onsuccess = async () => {
        const records = req.result || [];
        records.sort((a, b) => (a.order || 0) - (b.order || 0));
        const restored = [];
        for (const rec of records) {
          try {
            const canvas = await blobToCanvas(rec.sourceBlob);
            restored.push({
              id: rec.id,
              name: rec.name,
              animation: rec.animation,
              source: canvas,
              _sourceBlob: rec.sourceBlob,
              cols: rec.cols,
              rows: rec.rows,
              frameW: rec.frameW,
              frameH: rec.frameH,
              sourceScale: rec.sourceScale != null ? rec.sourceScale : 1,
              sourceOffsetX: rec.sourceOffsetX || 0,
              sourceOffsetY: rec.sourceOffsetY || 0,
              bg: rec.bg,
              frames: rec.frames,
              _order: rec.order || 0,
            });
          } catch (e) {
            console.warn('Failed to restore sheet', rec.id, e);
          }
        }
        resolve(restored);
      };
      req.onerror = () => reject(req.error);
    });
  }

  async function deleteSheet(id) {
    await withStore('readwrite', (store) => store.delete(id));
  }

  async function clearAll() {
    await withStore('readwrite', (store) => store.clear());
  }

  global.SheetStore = {
    saveSheet, saveAll, loadAll, deleteSheet, clearAll,
  };
})(window);
