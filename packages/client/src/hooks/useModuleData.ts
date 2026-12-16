import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useChronotopStore } from '../store/useChronotopStore.js';

export function useModuleRequest() {
  const { moduleId } = useParams<{ moduleId: string }>();
  const loadModuleData = useChronotopStore(s => s.loadModuleData);
  const currentModuleId = useChronotopStore(s => s.currentModuleId);
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!moduleId || moduleId === currentModuleId) return;
    let active = true;
    setFailed(false);
    loadModuleData(moduleId).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [moduleId, currentModuleId, loadModuleData, attempt]);

  return { moduleId, ready: moduleId === currentModuleId, failed, retry: () => setAttempt(n => n + 1) };
}

export function useModuleData() {
  return useModuleRequest().moduleId;
}
