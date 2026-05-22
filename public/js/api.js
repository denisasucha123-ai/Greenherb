const API = (() => {
  async function request(path, options = {}) {
    const headers = options.headers || {};
    const token = GreenStorage.getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
    if (!(options.body instanceof FormData)) headers['Content-Type'] = 'application/json';

    const response = await fetch(path, { ...options, headers });
    if (!response.ok) {
      const payload = await response.json().catch(() => ({}));
      throw new Error(payload.message || `Request failed with ${response.status}`);
    }
    return response.headers.get('content-type')?.includes('application/json') ? response.json() : response.text();
  }

  async function queueable(path, method, body) {
    if (!navigator.onLine && method !== 'GET') {
      await GreenStorage.queueOperation({ path, method, body });
      return { queued: true };
    }
    return request(path, { method, body: body instanceof FormData ? body : JSON.stringify(body) });
  }

  async function syncPending() {
    const pending = await GreenStorage.getPendingOperations();
    for (const op of pending) {
      await request(op.path, { method: op.method, body: JSON.stringify(op.body) });
      await GreenStorage.removePendingOperation(op.id);
    }
    return pending.length;
  }

  return {
    login: (email, password) => request('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
    list: (resource) => request(`/api/${resource}`),
    create: (resource, body) => queueable(`/api/${resource}`, 'POST', body),
    update: (resource, id, body) => queueable(`/api/${resource}/${id}`, 'PUT', body),
    updateBatch: (id, body) => queueable(`/api/batches/${id}`, 'PUT', body),
    registerBatchLoss: (id, body) => queueable(`/api/batches/${id}/losses`, 'POST', body),
    splitBatch: (id, body) => queueable(`/api/batches/${id}/split`, 'POST', body),
    completeTask: (id) => queueable(`/api/tasks/${id}/complete`, 'PATCH', {}),
    resolveAlert: (id) => queueable(`/api/alerts/${id}/resolve`, 'PATCH', { justification: 'Handled from dashboard' }),
    ignoreAlert: (id, justification) => queueable(`/api/alerts/${id}/ignore`, 'PATCH', { justification }),
    importHerbs: (formData) => request('/api/herbs/import', { method: 'POST', body: formData, headers: {} }),
    async downloadReport(format) {
      const token = GreenStorage.getToken();
      const response = await fetch(`/api/reports/export${format === 'csv' ? '?format=csv' : ''}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Report download failed');
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = format === 'csv' ? 'greenherb-report.csv' : 'greenherb-report.xlsx';
      link.click();
      URL.revokeObjectURL(url);
    },
    syncPending
  };
})();
