import { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { categoryOf, Debt, Expense, formatDate, formatMoney, formatReminder, formatTime, inMonth, MONTHS, monthTotals, Pending, Reminder, State } from './logic';
import { Button, C, Card, Choices, H, Input, P } from './ui';
import { Update } from './store';

export function ExpensesScreen({ state, openExpense, openPending }: { state: State; openExpense: (e?: Expense) => void; openPending: (p: Pending) => void }) {
  const today = new Date();
  const [offset, setOffset] = useState(0);
  const [filter, setFilter] = useState<string | null>(null);
  const shown = new Date(today.getFullYear(), today.getMonth() + offset, 1);
  const totals = monthTotals(state.expenses, shown.getFullYear(), shown.getMonth(), state.cur);
  const list = inMonth(state.expenses, shown.getFullYear(), shown.getMonth()).filter((e) => !filter || e.cat === filter);
  const move = (by: number) => { setOffset(offset + by); setFilter(null); };
  return (
    <>
      {[...state.pending].reverse().map((p) => (
        <Pressable key={p.id} accessibilityRole="button" onPress={() => openPending(p)}>
          <Card style={{ backgroundColor: C.warn }}>
            <Text style={[s.bold, { color: C.warnInk }]}>ഇത് എന്ത് ചെലവ്?</Text>
            <Text style={[s.big, { color: C.warnInk }]}>{p.milli ? formatMoney(p.milli, p.cur) : 'തുക കണ്ടെത്തിയില്ല'}</Text>
            <P style={{ color: C.warnInk }}>{p.merchant || p.sms.slice(0, 80)}</P>
          </Card>
        </Pressable>
      ))}
      <View style={s.row}>
        <Pressable accessibilityRole="button" accessibilityLabel="മുൻ മാസം" onPress={() => move(-1)} style={s.arrow}><Text style={s.arrowText}>‹</Text></Pressable>
        <Text style={s.bold}>{MONTHS[shown.getMonth()]} {shown.getFullYear()}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="അടുത്ത മാസം" disabled={offset >= 0} onPress={() => move(1)} style={[s.arrow, offset >= 0 && { opacity: 0.25 }]}><Text style={s.arrowText}>›</Text></Pressable>
      </View>
      {totals.map((t) => (
        <Card key={t.cur}>
          <P style={{ color: C.soft }}>ആകെ ചെലവ്</P>
          <Text style={s.total}>{formatMoney(t.total, t.cur)}</Text>
          {t.cats.map(({ id, milli }) => {
            const c = categoryOf(id);
            return (
              <Pressable key={id} accessibilityRole="button" accessibilityState={{ selected: filter === id }} onPress={() => setFilter(filter === id ? null : id)}
                style={[s.cat, filter && filter !== id ? { opacity: 0.4 } : null]}>
                <View style={s.between}>
                  <Text style={s.item}>{c.icon} {c.label}</Text>
                  <Text style={s.item}>{formatMoney(milli, t.cur)}</Text>
                </View>
                <View style={s.track}><View style={[s.bar, { width: `${Math.max(1, (milli / t.total) * 100)}%`, backgroundColor: c.color }]} /></View>
              </Pressable>
            );
          })}
        </Card>
      ))}
      <Button title="+ ചെലവ് ചേർക്കുക" onPress={() => openExpense()} />
      <View style={{ height: 16 }} />
      {list.length === 0 ? <P style={s.empty}>ഈ മാസം ചെലവൊന്നും ചേർത്തിട്ടില്ല.</P> : (
        <Card>
          {list.map((e, i) => (
            <Pressable key={e.id} accessibilityRole="button" onPress={() => openExpense(e)} style={[s.listRow, i > 0 && s.divider]}>
              <View style={{ flex: 1 }}>
                <Text style={s.item} numberOfLines={1}>{categoryOf(e.cat).icon} {e.note || categoryOf(e.cat).label}</Text>
                <Text style={s.sub}>{formatDate(e.at)}</Text>
              </View>
              <Text style={[s.item, { fontWeight: '600' }]}>{formatMoney(e.milli, e.cur)}</Text>
            </Pressable>
          ))}
        </Card>
      )}
    </>
  );
}

export function DebtsScreen({ state, update, open }: { state: State; update: Update; open: (d?: Debt) => void }) {
  const settle = (id: string, settled: boolean) => update((st) => ({ ...st, debts: st.debts.map((d) => (d.id === id ? { ...d, settled } : d)) }));
  const active = state.debts.filter((d) => !d.settled).sort((a, b) => (a.due ?? Infinity) - (b.due ?? Infinity));
  const settled = state.debts.filter((d) => d.settled);
  const section = (title: string, dir: Debt['dir']) => {
    const list = active.filter((d) => d.dir === dir);
    const sums = new Map<string, number>();
    list.forEach((d) => sums.set(d.cur, (sums.get(d.cur) ?? 0) + d.milli));
    return (
      <Card>
        <H>{title}</H>
        {list.length === 0 ? <P style={{ color: C.soft }}>ഒന്നുമില്ല</P> : <Text style={s.big}>{[...sums].map(([c, m]) => formatMoney(m, c)).join(' + ')}</Text>}
        {list.map((d) => (
          <View key={d.id} style={[s.listRow, s.divider]}>
            <Pressable style={{ flex: 1 }} accessibilityRole="button" onPress={() => open(d)}>
              <Text style={[s.item, { fontWeight: '600' }]}>{d.person} · {formatMoney(d.milli, d.cur)}</Text>
              {d.due && <Text style={[s.sub, d.due < Date.now() && { color: C.bad }]}>{formatDate(d.due)}, {formatTime(d.due)}{d.due < Date.now() ? ' (കഴിഞ്ഞു)' : ''}</Text>}
              {!!d.note && <Text style={s.sub}>{d.note}</Text>}
            </Pressable>
            <Button kind="plain" title={dir === 'toMe' ? 'കിട്ടി ✓' : 'കൊടുത്തു ✓'} onPress={() => settle(d.id, true)} />
          </View>
        ))}
      </Card>
    );
  };
  return (
    <>
      {section('എനിക്ക് തരാനുള്ളവർ', 'toMe')}
      {section('ഞാൻ കൊടുക്കാനുള്ളത്', 'byMe')}
      <Button title="+ കടം ചേർക്കുക" onPress={() => open()} />
      <View style={{ height: 16 }} />
      {settled.length > 0 && (
        <Card>
          <H>തീർത്തവ</H>
          {settled.map((d) => (
            <View key={d.id} style={[s.listRow, s.divider]}>
              <Pressable style={{ flex: 1 }} accessibilityRole="button" onPress={() => open(d)}>
                <Text style={[s.item, { color: C.soft }]}>{d.person} · {formatMoney(d.milli, d.cur)}</Text>
                <Text style={s.sub}>{d.dir === 'toMe' ? 'കിട്ടി' : 'കൊടുത്തു'}</Text>
              </Pressable>
              <Button kind="plain" title="തിരികെ" onPress={() => settle(d.id, false)} />
            </View>
          ))}
        </Card>
      )}
    </>
  );
}

export function RemindersScreen({ state, update, open }: { state: State; update: Update; open: (r?: Reminder) => void }) {
  const setDone = (id: string, done: boolean) => update((st) => ({ ...st, reminders: st.reminders.map((r) => (r.id === id ? { ...r, done } : r)) }));
  const list = [...state.reminders].sort((a, b) => Number(a.done) - Number(b.done) || a.at - b.at);
  return (
    <>
      <Button title="+ റിമൈൻഡർ ചേർക്കുക" onPress={() => open()} />
      <View style={{ height: 16 }} />
      {list.length === 0 ? <P style={s.empty}>റിമൈൻഡർ ഒന്നുമില്ല.</P> : (
        <Card>
          {list.map((r, i) => {
            const past = !r.done && r.repeat === 'none' && r.at < Date.now();
            return (
              <View key={r.id} style={[s.listRow, i > 0 && s.divider]}>
                <Pressable style={{ flex: 1 }} accessibilityRole="button" onPress={() => open(r)}>
                  <Text style={[s.item, r.done && { color: C.soft, textDecorationLine: 'line-through' }]}>{r.title}</Text>
                  <Text style={[s.sub, past && { color: C.bad }]}>{formatReminder(r)}{past ? ' (കഴിഞ്ഞു)' : ''}</Text>
                </Pressable>
                {/* A finished one-time reminder in the past cannot ring again; open it to pick a new time. */}
                {r.done
                  ? (r.repeat !== 'none' || r.at > Date.now()) && <Button kind="plain" title="ഓൺ" onPress={() => setDone(r.id, false)} />
                  : <Button kind="plain" title={r.repeat === 'none' ? 'കഴിഞ്ഞു ✓' : 'ഓഫ്'} onPress={() => setDone(r.id, true)} />}
              </View>
            );
          })}
        </Card>
      )}
    </>
  );
}

const STEPS = [
  'Shortcuts ആപ്പ് → Automation → + → Message.',
  'Sender-ൽ BBK തിരഞ്ഞെടുക്കാൻ പറ്റുമെങ്കിൽ അത്. പറ്റുന്നില്ലെങ്കിൽ “Message Contains”-ൽ BHD എന്ന് എഴുതൂ.',
  '“Run Immediately” തിരഞ്ഞെടുത്ത് Next → New Blank Automation.',
  '“URL Encode” ആക്ഷൻ ചേർക്കൂ. അതിൽ “Shortcut Input” ഇടൂ.',
  '“Open URLs” ആക്ഷൻ ചേർക്കൂ. അതിൽ nextachelavu://add?sms= എന്ന് എഴുതി, തൊട്ടുപിന്നാലെ “URL Encoded Text” ഇടൂ. Done.',
];
export function SettingsScreen({ state, update, onSms }: { state: State; update: Update; onSms: (sms: string) => void }) {
  const [sms, setSms] = useState('');
  return (
    <>
      <Card>
        <H>കറൻസി</H>
        <Choices value={state.cur} onChange={(cur) => update((st) => ({ ...st, cur }))} options={[{ id: 'BHD', label: 'BHD ദിനാർ' }, { id: 'INR', label: '₹ രൂപ' }]} />
        <P style={{ color: C.soft, marginTop: 8 }}>ഇനി ചേർക്കുന്നവയ്ക്കാണ് ഇത്. പഴയവയുടെ കറൻസി മാറില്ല; രണ്ടും വേറെ വേറെ കൂട്ടും.</P>
      </Card>
      <Card>
        <H>SMS ഒട്ടിക്കുക</H>
        <P style={{ color: C.soft, marginBottom: 8 }}>ഓട്ടോമേഷൻ നടന്നില്ലെങ്കിൽ ബാങ്ക് SMS കോപ്പി ചെയ്ത് ഇവിടെ ഇടാം.</P>
        <Input value={sms} onChangeText={setSms} multiline placeholder="SMS ഇവിടെ" accessibilityLabel="SMS" style={{ minHeight: 90, textAlignVertical: 'top' }} />
        <View style={{ height: 10 }} />
        <Button title="തുക കണ്ടെത്തുക" disabled={!sms.trim()} onPress={() => { onSms(sms.trim()); setSms(''); }} />
      </Card>
      <Card>
        <H>BBK SMS ഓട്ടോമേഷൻ</H>
        {STEPS.map((t, i) => <P key={t} style={{ marginBottom: 8 }}>{i + 1}. {t}</P>)}
        <Button kind="plain" title="Shortcuts തുറക്കുക" onPress={() => { Linking.openURL('shortcuts://').catch(() => {}); }} />
      </Card>
    </>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  between: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  arrow: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  arrowText: { fontSize: 34, lineHeight: 40, color: C.main },
  bold: { fontSize: 18, lineHeight: 28, fontWeight: '700', color: C.ink },
  big: { fontSize: 24, lineHeight: 34, fontWeight: '700', color: C.ink },
  total: { fontSize: 34, lineHeight: 44, fontWeight: '800', color: C.ink, marginBottom: 6 },
  cat: { paddingVertical: 8 },
  track: { height: 6, borderRadius: 3, backgroundColor: C.bg, marginTop: 4 },
  bar: { height: 6, borderRadius: 3 },
  item: { fontSize: 16, lineHeight: 25, color: C.ink },
  sub: { fontSize: 14, lineHeight: 22, color: C.soft },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10 },
  divider: { borderTopWidth: 1, borderTopColor: C.line },
  empty: { textAlign: 'center', color: C.soft, padding: 20 },
});
