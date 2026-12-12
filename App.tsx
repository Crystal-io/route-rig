import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert, StatusBar } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Updates from 'expo-updates';
import { DagstaatForm } from './src/types';
import { LanguageProvider, useLang } from './src/i18n/LanguageContext';
import { clearDraft } from './src/storage/draft';
import FormScreen from './src/screens/FormScreen';
import HistoryScreen from './src/screens/HistoryScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import StatisticsScreen from './src/screens/StatisticsScreen';

type Tab = 'new' | 'history' | 'stats' | 'settings';

function LangToggle() {
  const { lang, toggle } = useLang();
  return (
    <TouchableOpacity onPress={toggle} style={st.langBtn}>
      <Text style={st.langInactive}>{lang === 'nl' ? 'EN' : 'NL'}</Text>
      <View style={st.langDivider} />
      <Text style={st.langActive}>{lang === 'nl' ? 'NL' : 'EN'}</Text>
    </TouchableOpacity>
  );
}

function UpdateBanner() {
  const { isUpdateAvailable, isUpdatePending } = Updates.useUpdates();
  const [dismissed, setDismissed] = useState(false);

  if (dismissed || (!isUpdateAvailable && !isUpdatePending)) return null;

  if (isUpdatePending) {
    return (
      <View style={ub.banner}>
        <Text style={ub.txt}>✅ Update ready — restart to apply</Text>
        <TouchableOpacity onPress={() => Updates.reloadAsync()} style={ub.btn}>
          <Text style={ub.btnTxt}>Restart</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={ub.banner}>
      <Text style={ub.txt}>🔄 New update available</Text>
      <TouchableOpacity
        onPress={async () => {
          try {
            await Updates.fetchUpdateAsync();
            // isUpdatePending will flip to true — banner re-renders
          } catch {
            setDismissed(true);
          }
        }}
        style={ub.btn}
      >
        <Text style={ub.btnTxt}>Download</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={() => setDismissed(true)} style={ub.close}>
        <Text style={ub.closeTxt}>✕</Text>
      </TouchableOpacity>
    </View>
  );
}

function AppInner() {
  const { t } = useLang();
  const [tab, setTab] = useState<Tab>('new');
  const [editForm, setEditForm] = useState<DagstaatForm | undefined>(undefined);
  const [formKey, setFormKey] = useState('initial');
  const [skipDraft, setSkipDraft] = useState(false);
  const [fromHistory, setFromHistory] = useState(false);
  const [historyTrigger, setHistoryTrigger] = useState(0);
  const insets = useSafeAreaInsets();

  function openFromHistory(form: DagstaatForm) {
    setEditForm(form);
    setSkipDraft(true);
    setFromHistory(true);
    setFormKey('history-' + form.id);
    setTab('new');
  }

  function handleNewForm() {
    Alert.alert(
      t.alertDiscardTitle,
      t.alertDiscardMsg,
      [
        { text: t.alertDiscardCancel, style: 'cancel' },
        {
          text: t.alertDiscardOk,
          onPress: async () => {
            await clearDraft();
            setEditForm(undefined);
            setSkipDraft(true);
            setFromHistory(false);
            setFormKey('new-' + Date.now());
            setTab('new');
          },
        },
      ]
    );
  }

  function handleSaved() {
    setHistoryTrigger(n => n + 1);
  }

  return (
    <View style={[st.safe, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <StatusBar barStyle="light-content" />
      <UpdateBanner />

      {/* Top bar */}
      <View style={st.topbar}>
        <View style={st.titleBlock}>
          <Text style={st.topTitle}>🚛 {t.appTitle}</Text>
          <Text style={st.topSub}>{t.appSubtitle}</Text>
        </View>
        <View style={st.topRight}>
          <LangToggle />
          {tab === 'new' && (
            <TouchableOpacity onPress={handleNewForm} style={st.newBtn}>
              <Text style={st.newBtnTxt}>{t.btnNew}</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Content */}
      <View style={st.content}>
        {tab === 'new' && (
          <FormScreen
            key={formKey}
            initialForm={editForm}
            skipDraft={skipDraft}
            fromHistory={fromHistory}
            onSaved={handleSaved}
          />
        )}
        {tab === 'history' && (
          <HistoryScreen onOpen={openFromHistory} refreshTrigger={historyTrigger} />
        )}
        {tab === 'stats' && (
          <StatisticsScreen refreshTrigger={historyTrigger} />
        )}
        {tab === 'settings' && <SettingsScreen />}
      </View>

      {/* Bottom tabs */}
      <View style={st.tabbar}>
        <TouchableOpacity style={[st.tab, tab === 'new' && st.tabActive]} onPress={() => setTab('new')}>
          <Text style={st.tabIcon}>📝</Text>
          <Text style={[st.tabLabel, tab === 'new' && st.tabLabelActive]}>{t.tabNew}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[st.tab, tab === 'history' && st.tabActive]} onPress={() => setTab('history')}>
          <Text style={st.tabIcon}>📂</Text>
          <Text style={[st.tabLabel, tab === 'history' && st.tabLabelActive]}>{t.tabHistory}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[st.tab, tab === 'stats' && st.tabActive]} onPress={() => setTab('stats')}>
          <Text style={st.tabIcon}>📊</Text>
          <Text style={[st.tabLabel, tab === 'stats' && st.tabLabelActive]}>{t.tabStats}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[st.tab, tab === 'settings' && st.tabActive]} onPress={() => setTab('settings')}>
          <Text style={st.tabIcon}>⚙️</Text>
          <Text style={[st.tabLabel, tab === 'settings' && st.tabLabelActive]}>{t.tabSettings}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <LanguageProvider>
        <AppInner />
      </LanguageProvider>
    </SafeAreaProvider>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#1565C0' },
  topbar: {
    backgroundColor: '#1565C0',
    paddingHorizontal: 16, paddingVertical: 12,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  titleBlock: { flex: 1 },
  topTitle: { color: '#fff', fontSize: 18, fontWeight: '700' },
  topSub: { color: '#90caf9', fontSize: 12 },
  topRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  langBtn: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5, gap: 6,
  },
  langActive: { color: '#fff', fontWeight: '800', fontSize: 13 },
  langInactive: { color: 'rgba(255,255,255,0.45)', fontWeight: '600', fontSize: 13 },
  langDivider: { width: 1, height: 14, backgroundColor: 'rgba(255,255,255,0.3)' },
  newBtn: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 20, paddingHorizontal: 14, paddingVertical: 6,
  },
  newBtnTxt: { color: '#fff', fontWeight: '600', fontSize: 13 },
  content: { flex: 1 },
  tabbar: {
    flexDirection: 'row', backgroundColor: '#fff',
    borderTopWidth: 1, borderTopColor: '#e0e0e0',
  },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 10 },
  tabActive: { borderTopWidth: 3, borderTopColor: '#1565C0' },
  tabIcon: { fontSize: 22 },
  tabLabel: { fontSize: 11, color: '#888', marginTop: 2 },
  tabLabelActive: { color: '#1565C0', fontWeight: '700' },
});

const ub = StyleSheet.create({
  banner: {
    backgroundColor: '#0d47a1', flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 14, paddingVertical: 10, gap: 8,
  },
  txt: { flex: 1, color: '#fff', fontSize: 13, fontWeight: '600' },
  btn: {
    backgroundColor: '#fff', borderRadius: 16,
    paddingHorizontal: 12, paddingVertical: 5,
  },
  btnTxt: { color: '#0d47a1', fontSize: 12, fontWeight: '700' },
  close: { padding: 4 },
  closeTxt: { color: 'rgba(255,255,255,0.7)', fontSize: 16 },
});
