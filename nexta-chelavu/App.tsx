import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, AppState, KeyboardAvoidingView, Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { DebtForm, ExpenseForm, ReminderForm } from './src/forms';
import { Debt, Expense, formatMoney, parseSms, Pending, Reminder, smsFromUrl } from './src/logic';
import { askPermission, hasPermission, syncNotifications } from './src/notify';
import { DebtsScreen, ExpensesScreen, RemindersScreen, SettingsScreen } from './src/screens';
import { newId, useStore } from './src/store';
import { Button, C, P } from './src/ui';

type Sheet =
  | { kind: 'expense'; item?: Expense } | { kind: 'pending'; item: Pending }
  | { kind: 'debt'; item?: Debt } | { kind: 'reminder'; item?: Reminder };
const TABS = [
  { id: 'expenses', label: 'ചെലവ്', icon: '📊' }, { id: 'debts', label: 'കടം', icon: '🤝' },
  { id: 'reminders', label: 'റിമൈൻഡർ', icon: '🔔' }, { id: 'settings', label: 'ക്രമീകരണം', icon: '⚙️' },
] as const;
type Tab = (typeof TABS)[number]['id'];

const put = <T extends { id: string }>(list: T[], item: T) =>
  list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item];
const without = <T extends { id: string }>(list: T[], id: string) => list.filter((x) => x.id !== id);

function confirmDelete(yes: () => void) {
  if (Platform.OS === 'web') return yes(); // Alert has no web version; web is only used for development
  Alert.alert('ഡിലീറ്റ് ചെയ്യട്ടെ?', 'ഇത് തിരികെ കിട്ടില്ല.', [{ text: 'വേണ്ട', style: 'cancel' }, { text: 'ഡിലീറ്റ്', style: 'destructive', onPress: yes }]);
}
const saveFailed = () => Alert.alert('സേവ് ആയില്ല', 'ഫോണിൽ സ്ഥലം ഉണ്ടോ എന്ന് നോക്കി വീണ്ടും ശ്രമിക്കൂ.');

function Main() {
  const { state, update, loadError, reload, current } = useStore(saveFailed);
  const [tab, setTab] = useState<Tab>('expenses');
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [notice, setNotice] = useState('');
  const [blocked, setBlocked] = useState(false);
  const sheetOpen = useRef(false);
  sheetOpen.current = sheet !== null;

  const onSms = useCallback((sms: string) => {
    const s = current.current;
    if (!s) return;
    const now = Date.now();
    // The same link can be delivered twice on launch.
    if ([...s.pending, ...s.expenses].some((x) => x.sms === sms && now - x.at < 120_000)) return;
    const p = parseSms(sms);
    setTab('expenses');
    if (p.type === 'ignore') return setNotice('OTP / നടക്കാത്ത ഇടപാട് ആയതിനാൽ ഈ SMS ചേർത്തില്ല.');
    if (p.type === 'credit') return setNotice(`${formatMoney(p.milli!, p.cur!)} അക്കൗണ്ടിൽ വന്നതാണ്. ചെലവായി ചേർത്തില്ല.`);
    const item: Pending = { id: newId(), milli: p.milli, cur: p.cur ?? s.cur, merchant: p.merchant, sms, at: now };
    update((st) => ({ ...st, pending: [...st.pending, item] }));
    setNotice('');
    // If a form is already open, keep what is being typed: the question waits on the first tab.
    if (!sheetOpen.current) setSheet({ kind: 'pending', item });
  }, [current, update]);

  const ready = state !== null;
  useEffect(() => {
    if (!ready) return;
    const handle = (url?: string | null) => { const sms = url && smsFromUrl(url); if (sms) onSms(sms); };
    Linking.getInitialURL().then(handle).catch(() => {});
    const sub = Linking.addEventListener('url', (e) => handle(e.url));
    return () => sub.remove();
  }, [ready, onSms]);

  const wantsAlerts = !!state && (state.reminders.some((r) => !r.done) || state.debts.some((d) => !d.settled && d.due));
  const reminders = state?.reminders, debts = state?.debts;
  useEffect(() => {
    if (!current.current) return;
    const sync = async () => {
      setBlocked(wantsAlerts && !(await hasPermission()));
      if (current.current) await syncNotifications(current.current);
    };
    const run = () => { sync().catch(() => setNotice('റിമൈൻഡർ സെറ്റ് ആയില്ല. ആപ്പ് അടച്ച് വീണ്ടും തുറക്കൂ.')); };
    run();
    // Again on return to the app: permission may have changed in Settings, and more dates may now fit the iOS limit.
    const sub = AppState.addEventListener('change', (a) => { if (a === 'active') run(); });
    return () => sub.remove();
  }, [reminders, debts, wantsAlerts, current]);

  if (loadError) return <View style={s.center}><P>സേവ് ചെയ്ത വിവരങ്ങൾ വായിക്കാനായില്ല. ഒന്നും മായ്ച്ചിട്ടില്ല.</P><Button title="വീണ്ടും ശ്രമിക്കുക" onPress={reload} /></View>;
  if (!state) return <View style={s.center} />;

  const close = () => setSheet(null);
  const saveWithAlert = async (needsAlert: boolean, save: () => void) => {
    close();
    if (needsAlert) await askPermission().catch(() => false);
    save();
  };
  const titles = { expense: 'ചെലവ്', pending: 'ഇത് എന്ത് ചെലവ്?', debt: 'കടം', reminder: 'റിമൈൻഡർ' };

  return (
    <SafeAreaView style={s.root}>
      <StatusBar style="dark" />
      <Text style={s.title}>Nexta Chelavu</Text>
      <ScrollView key={tab} contentContainerStyle={s.body} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        {!!notice && <Pressable accessibilityRole="button" onPress={() => setNotice('')} style={s.notice}><P style={{ color: C.warnInk }}>{notice}  ✕</P></Pressable>}
        {blocked && (
          <View style={s.notice}>
            <P style={{ color: C.warnInk }}>നോട്ടിഫിക്കേഷൻ ഓഫ് ആണ്. റിമൈൻഡർ വരില്ല.</P>
            <Button kind="plain" title="Settings തുറന്ന് ഓൺ ആക്കുക" onPress={() => { Linking.openSettings().catch(() => {}); }} />
          </View>
        )}
        {tab === 'expenses' && <ExpensesScreen state={state} openExpense={(item) => setSheet({ kind: 'expense', item })} openPending={(item) => setSheet({ kind: 'pending', item })} />}
        {tab === 'debts' && <DebtsScreen state={state} update={update} open={(item) => setSheet({ kind: 'debt', item })} />}
        {tab === 'reminders' && <RemindersScreen state={state} update={update} open={(item) => setSheet({ kind: 'reminder', item })} />}
        {tab === 'settings' && <SettingsScreen state={state} update={update} onSms={onSms} />}
      </ScrollView>
      <View style={s.tabs}>
        {TABS.map((t) => (
          <Pressable key={t.id} accessibilityRole="tab" accessibilityState={{ selected: tab === t.id }} onPress={() => setTab(t.id)} style={s.tab}>
            <Text style={{ fontSize: 20, opacity: tab === t.id ? 1 : 0.5 }}>{t.icon}</Text>
            <Text numberOfLines={1} style={[s.tabText, tab === t.id && { color: C.main, fontWeight: '700' }]}>{t.label}</Text>
          </Pressable>
        ))}
      </View>

      <Modal visible={sheet !== null} animationType="slide" presentationStyle="pageSheet" onRequestClose={close}>
        <KeyboardAvoidingView behavior="padding" style={s.root}>
          {sheet && <>
            <View style={s.sheetHead}>
              <Text style={s.sheetTitle}>{titles[sheet.kind]}</Text>
              <Button kind="plain" title={sheet.kind === 'pending' ? 'പിന്നീട്' : 'അടയ്ക്കുക'} onPress={close} />
            </View>
            <ScrollView contentContainerStyle={s.body} keyboardShouldPersistTaps="handled">
              {sheet.kind === 'expense' && <ExpenseForm expense={sheet.item} cur={state.cur}
                onSave={(e) => { update((st) => ({ ...st, expenses: put(st.expenses, e) })); close(); }}
                onDelete={sheet.item && (() => confirmDelete(() => { update((st) => ({ ...st, expenses: without(st.expenses, sheet.item!.id) })); close(); }))} />}
              {sheet.kind === 'pending' && <ExpenseForm pending={sheet.item} cur={state.cur}
                onSave={(e) => { update((st) => ({ ...st, expenses: put(st.expenses, e), pending: without(st.pending, sheet.item.id) })); close(); }}
                onDelete={() => { update((st) => ({ ...st, pending: without(st.pending, sheet.item.id) })); close(); }} />}
              {sheet.kind === 'debt' && <DebtForm debt={sheet.item} cur={state.cur}
                onSave={(d) => saveWithAlert(!!d.due, () => update((st) => ({ ...st, debts: put(st.debts, d) })))}
                onDelete={sheet.item && (() => confirmDelete(() => { update((st) => ({ ...st, debts: without(st.debts, sheet.item!.id) })); close(); }))} />}
              {sheet.kind === 'reminder' && <ReminderForm reminder={sheet.item}
                onSave={(r) => saveWithAlert(true, () => update((st) => ({ ...st, reminders: put(st.reminders, r) })))}
                onDelete={sheet.item && (() => confirmDelete(() => { update((st) => ({ ...st, reminders: without(st.reminders, sheet.item!.id) })); close(); }))} />}
            </ScrollView>
          </>}
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

export default function App() {
  return <SafeAreaProvider><Main /></SafeAreaProvider>;
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  center: { flex: 1, justifyContent: 'center', padding: 24, gap: 16, backgroundColor: C.bg },
  title: { fontSize: 22, lineHeight: 32, fontWeight: '800', color: C.main, paddingHorizontal: 16, paddingVertical: 8 },
  body: { padding: 16, paddingBottom: 40 },
  notice: { backgroundColor: C.warn, borderRadius: 14, padding: 14, marginBottom: 12 },
  tabs: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.card },
  tab: { flex: 1, minHeight: 58, alignItems: 'center', justifyContent: 'center', paddingVertical: 6 },
  tabText: { fontSize: 12, lineHeight: 19, color: C.soft },
  sheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 16, paddingTop: 12 },
  sheetTitle: { fontSize: 20, lineHeight: 30, fontWeight: '700', color: C.ink, flex: 1 },
});
