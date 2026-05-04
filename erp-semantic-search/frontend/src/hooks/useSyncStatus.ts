import { useEffect, useState } from 'react';
import { apiClient } from '../api/client';
import { SyncStatusResponse, HealthResponse } from '../types';

export function useSyncStatus(pollIntervalMs = 5000) {
  const [syncStatus, setSyncStatus] = useState<SyncStatusResponse | null>(null);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [statusRes, healthRes] = await Promise.all([
          apiClient.get<SyncStatusResponse>('/sync/status'),
          apiClient.get<HealthResponse>('/health'),
        ]);
        setSyncStatus(statusRes.data);
        setHealth(healthRes.data);
      } catch {
        // Silently ignore — UI degrades gracefully
      } finally {
        setLoading(false);
      }
    };

    fetchAll();
    const interval = setInterval(fetchAll, pollIntervalMs);
    return () => clearInterval(interval);
  }, [pollIntervalMs]);

  const triggerSync = async () => {
    try {
      await apiClient.post('/sync/trigger', {});
    } catch {
      // Ignore
    }
  };

  return { syncStatus, health, loading, triggerSync };
}
