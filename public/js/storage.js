const GreenStorage = (() => {
  const dbName = 'greenherb-offline';
  const version = 1;
  const stores = ['entityCache', 'recentHistory', 'pendingOperations'];

  function openDb() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(dbName, version);
      request.onupgradeneeded = () => {
        const db = request.result;
        stores.forEach((store) => {
          if (!db.objectStoreNames.contains(store)) db.createObjectStore(store, { keyPath: 'id' });
        });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async function put(store, value) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(store, 'readwrite');
      tx.objectStore(store).put(value);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
  }

  async function all(store) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const request = db.transaction(store).objectStore(store).getAll();
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });
  }

  async function remove(store, id) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(store, 'readwrite');
      tx.objectStore(store).delete(id);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
  }

  return {
    setSession(token, user) {
      sessionStorage.setItem('greenherb.token', token);
      sessionStorage.setItem('greenherb.user', JSON.stringify(user));
    },
    getToken() {
      return sessionStorage.getItem('greenherb.token');
    },
    getUser() {
      const raw = sessionStorage.getItem('greenherb.user');
      return raw ? JSON.parse(raw) : null;
    },
    clearSession() {
      sessionStorage.removeItem('greenherb.token');
      sessionStorage.removeItem('greenherb.user');
    },
    setLastView(view) {
      localStorage.setItem('greenherb.lastView', view);
    },
    getLastView() {
      return localStorage.getItem('greenherb.lastView') || 'dashboard';
    },
    cacheEntities(type, data) {
      return put('entityCache', { id: type, data, savedAt: Date.now() });
    },
    async getEntities(type) {
      return (await all('entityCache')).find((item) => item.id === type)?.data || [];
    },
    addHistory(entry) {
      return put('recentHistory', { id: crypto.randomUUID(), ...entry, at: new Date().toISOString() });
    },
    getHistory() {
      return all('recentHistory');
    },
    queueOperation(operation) {
      return put('pendingOperations', { id: crypto.randomUUID(), ...operation, queuedAt: new Date().toISOString() });
    },
    getPendingOperations() {
      return all('pendingOperations');
    },
    removePendingOperation(id) {
      return remove('pendingOperations', id);
    }
  };
})();
