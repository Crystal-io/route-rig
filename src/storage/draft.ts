import AsyncStorage from '@react-native-async-storage/async-storage';
import { DagstaatForm } from '../types';

const KEY = 'form_draft';

export async function saveDraft(form: DagstaatForm): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(form));
  } catch {}
}

export async function loadDraft(): Promise<DagstaatForm | null> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    // Basic sanity check
    if (!parsed || typeof parsed.id !== 'string' || !Array.isArray(parsed.rows)) return null;
    return parsed as DagstaatForm;
  } catch {
    return null;
  }
}

export async function clearDraft(): Promise<void> {
  try {
    await AsyncStorage.removeItem(KEY);
  } catch {}
}
