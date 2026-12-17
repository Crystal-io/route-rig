import React, { useEffect, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, Alert, KeyboardAvoidingView, Platform,
} from 'react-native';
import { DriverProfile } from '../types';
import { getProfile, saveProfile } from '../storage/profile';
import { useLang } from '../i18n/LanguageContext';

export default function SettingsScreen() {
  const { t } = useLang();
  const [profile, setProfile] = useState<DriverProfile>({ naam: '', kenteken: '', emailTo: '' });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    getProfile().then(setProfile);
  }, []);

  function set<K extends keyof DriverProfile>(key: K, val: string) {
    setProfile(p => ({ ...p, [key]: val }));
    setSaved(false);
  }

  async function handleSave() {
    await saveProfile(profile);
    setSaved(true);
    Alert.alert(t.settingsSaved, t.settingsSavedMsg);
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView style={s.scroll} contentContainerStyle={s.container} keyboardShouldPersistTaps="handled">
        <View style={s.section}>
          <Text style={s.sectionTitle}>{t.settingsProfile}</Text>

          <View style={s.field}>
            <Text style={s.label}>{t.settingsNaam}</Text>
            <TextInput
              value={profile.naam}
              onChangeText={v => set('naam', v)}
              placeholder={t.settingsNaamPlaceholder}
              autoCapitalize="words"
              style={s.input}
            />
          </View>

          <View style={s.field}>
            <Text style={s.label}>{t.settingsKenteken}</Text>
            <TextInput
              value={profile.kenteken}
              onChangeText={v => set('kenteken', v.toUpperCase())}
              placeholder="32-BFH-3"
              autoCapitalize="characters"
              style={s.input}
            />
          </View>

          <View style={s.field}>
            <Text style={s.label}>{t.settingsEmail}</Text>
            <TextInput
              value={profile.emailTo}
              onChangeText={v => set('emailTo', v)}
              placeholder="admin@chatos.nl"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              style={s.input}
            />
            <Text style={s.hint}>{t.settingsEmailHint}</Text>
          </View>
        </View>

        <TouchableOpacity style={[s.btn, saved && s.btnSaved]} onPress={handleSave}>
          <Text style={s.btnTxt}>{saved ? t.settingsSavedBtn : t.btnSaveSettings}</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: '#f0f4f8' },
  container: { padding: 14, paddingBottom: 40 },
  section: {
    backgroundColor: '#fff', borderRadius: 12, padding: 14,
    marginBottom: 14, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 5, elevation: 2,
  },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#1565C0', marginBottom: 12 },
  field: { marginBottom: 12 },
  label: { fontSize: 11, color: '#555', fontWeight: '600', marginBottom: 4, textTransform: 'uppercase' },
  input: {
    borderWidth: 1, borderColor: '#ddd', borderRadius: 8,
    paddingHorizontal: 10, paddingVertical: 8, fontSize: 15, backgroundColor: '#fafafa',
  },
  hint: { fontSize: 11, color: '#888', marginTop: 4 },
  btn: { backgroundColor: '#1565C0', borderRadius: 10, padding: 14, alignItems: 'center' },
  btnSaved: { backgroundColor: '#2e7d32' },
  btnTxt: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
