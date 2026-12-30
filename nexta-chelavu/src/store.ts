import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useState } from 'react';
import { emptyState, State } from './logic';

const KEY = 'nexta-chelavu/v1';
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export type Update = (fn: (s: State) => State) => void;

export function useStore(onSaveError: () => void) {
  const [state, setState] = useState<State | null>(null);
  const [loadError, setLoadError] = useState(false);
  const current = useRef<State | null>(null);
  const writes = useRef<Promise<unknown>>(Promise.resolve());

  const load = useCallback(async () => {
    setLoadError(false);
    try {
      const raw = await AsyncStorage.getItem(KEY);
      current.current = raw ? { ...emptyState, ...JSON.parse(raw) } : emptyState;
      setState(current.current);
    } catch {
      // Do not fall back to an empty state: the next save would wipe the user's records.
      setLoadError(true);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const update: Update = useCallback((fn) => {
    if (!current.current) return;
    const next = fn(current.current);
    if (next === current.current) return;
    current.current = next;
    setState(next);
    const json = JSON.stringify(next);
    writes.current = writes.current.then(() => AsyncStorage.setItem(KEY, json)).catch(onSaveError);
  }, [onSaveError]);

  return { state, update, loadError, reload: load, current };
}
