import AsyncStorage from '@react-native-async-storage/async-storage';
import { DriverProfile } from '../types';

const KEY = 'driver_profile';
const DEFAULT: DriverProfile = { naam: '', kenteken: '', emailTo: '' };

export async function getProfile(): Promise<DriverProfile> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return DEFAULT;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return DEFAULT;
    return { ...DEFAULT, ...parsed };
  } catch {
    return DEFAULT;
  }
}

export async function saveProfile(profile: DriverProfile): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(profile));
  } catch {}
}
