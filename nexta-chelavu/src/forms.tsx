import { useState } from 'react';
import { View } from 'react-native';
import { CATEGORIES, Debt, Expense, guessCategory, parseAmount, Pending, plainAmount, Reminder, Repeat, State, formatReminder } from './logic';
import { newId } from './store';
import { Button, C, Choices, DateField, Input, Label, P } from './ui';
import { VoiceButton } from './VoiceButton';

export function ExpenseForm({ expense, pending, cur, onSave, onDelete }: {
  expense?: Expense; pending?: Pending; cur: State['cur']; onSave: (e: Expense) => void; onDelete?: () => void;
}) {
  const from = expense ?? pending;
  const currency = from?.cur ?? cur;
  const [amount, setAmount] = useState(from?.milli ? plainAmount(from.milli, currency) : '');
  const [note, setNote] = useState(expense?.note ?? pending?.merchant ?? '');
  const [cat, setCat] = useState<string | null>(expense?.cat ?? guessCategory(pending?.merchant ?? ''));
  const [at, setAt] = useState(from?.at ?? Date.now());
  const milli = parseAmount(amount);

  const heard = (text: string) => { setNote(text); const g = guessCategory(text); if (g) setCat(g); };
  return (
    <View>
      {pending && <P style={{ color: C.soft, marginBottom: 6 }}>{pending.sms}</P>}
      <Label>തുക ({currency})</Label>
      <Input value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0.000" accessibilityLabel="തുക"
        autoFocus={!from} style={{ fontSize: 28, fontWeight: '700' }} />
      {amount !== '' && !milli && <P style={{ color: C.bad }}>തുക ശരിയല്ല</P>}
      <Label>ഇത് എന്ത് ചെലവ്?</Label>
      <VoiceButton onText={heard} />
      <View style={{ height: 12 }} />
      <Choices value={cat} onChange={setCat} options={CATEGORIES.map((c) => ({ id: c.id, label: `${c.icon} ${c.label}` }))} />
      <Label>കുറിപ്പ്</Label>
      <Input value={note} onChangeText={setNote} placeholder="വേണമെങ്കിൽ എഴുതാം" accessibilityLabel="കുറിപ്പ്" />
      <Label>തീയതി</Label>
      <DateField value={at} mode="date" onChange={setAt} max={new Date()} />
      <View style={{ height: 20 }} />
      <Button title="സേവ് ചെയ്യുക" disabled={!milli || !cat} onPress={() => onSave({
        id: expense?.id ?? newId(), milli: milli!, cur: currency, cat: cat!, note: note.trim(), at, sms: expense?.sms ?? pending?.sms,
      })} />
      {onDelete && <Button kind="bad" title={pending ? 'ഇത് ചെലവല്ല, ഒഴിവാക്കുക' : 'ഡിലീറ്റ് ചെയ്യുക'} onPress={onDelete} />}
    </View>
  );
}

function tomorrowAt9() { const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(9, 0, 0, 0); return +d; }

export function DebtForm({ debt, cur, onSave, onDelete }: { debt?: Debt; cur: State['cur']; onSave: (d: Debt) => void; onDelete?: () => void }) {
  const [dir, setDir] = useState<Debt['dir']>(debt?.dir ?? 'toMe');
  const [person, setPerson] = useState(debt?.person ?? '');
  const [amount, setAmount] = useState(debt ? plainAmount(debt.milli, debt.cur) : '');
  const [remind, setRemind] = useState<'yes' | 'no'>(debt && !debt.due ? 'no' : 'yes');
  const [due, setDue] = useState(debt?.due ?? tomorrowAt9());
  const [note, setNote] = useState(debt?.note ?? '');
  const currency = debt?.cur ?? cur;
  const milli = parseAmount(amount);
  // An old due date may stay while editing, but a newly picked one must be in the future.
  const late = remind === 'yes' && due <= Date.now() && due !== debt?.due;
  return (
    <View>
      <Choices value={dir} onChange={setDir} options={[{ id: 'toMe', label: 'എനിക്ക് തരാനുണ്ട്' }, { id: 'byMe', label: 'ഞാൻ കൊടുക്കാനുണ്ട്' }]} />
      <Label>{dir === 'toMe' ? 'ആര് തരാനുണ്ട്?' : 'ആർക്ക് കൊടുക്കാനുണ്ട്?'}</Label>
      <Input value={person} onChangeText={setPerson} placeholder="പേര്" accessibilityLabel="പേര്" />
      <Label>തുക ({currency})</Label>
      <Input value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0.000" accessibilityLabel="തുക" />
      {amount !== '' && !milli && <P style={{ color: C.bad }}>തുക ശരിയല്ല</P>}
      <Label>തീയതിയും റിമൈൻഡറും</Label>
      <Choices value={remind} onChange={setRemind} options={[{ id: 'yes', label: 'ഓർമ്മിപ്പിക്കണം' }, { id: 'no', label: 'തീയതി വേണ്ട' }]} />
      {remind === 'yes' && <View style={{ marginTop: 12 }}><DateField value={due} mode="datetime" onChange={setDue} /></View>}
      {late && <P style={{ color: C.bad }}>കഴിഞ്ഞുപോയ സമയമാണ്</P>}
      <Label>കുറിപ്പ്</Label>
      <Input value={note} onChangeText={setNote} placeholder="വേണമെങ്കിൽ എഴുതാം" accessibilityLabel="കുറിപ്പ്" />
      <View style={{ height: 20 }} />
      <Button title="സേവ് ചെയ്യുക" disabled={!milli || !person.trim() || late} onPress={() => onSave({
        id: debt?.id ?? newId(), dir, person: person.trim(), milli: milli!, cur: currency,
        due: remind === 'yes' ? due : null, note: note.trim(), settled: debt?.settled ?? false,
      })} />
      {onDelete && <Button kind="bad" title="ഡിലീറ്റ് ചെയ്യുക" onPress={onDelete} />}
    </View>
  );
}

export function ReminderForm({ reminder, onSave, onDelete }: { reminder?: Reminder; onSave: (r: Reminder) => void; onDelete?: () => void }) {
  const [title, setTitle] = useState(reminder?.title ?? '');
  const [repeat, setRepeat] = useState<Repeat>(reminder?.repeat ?? 'none');
  const [at, setAt] = useState(reminder?.at ?? tomorrowAt9());
  const late = repeat === 'none' && at <= Date.now();
  const value: Reminder = { id: reminder?.id ?? newId(), title: title.trim(), at, repeat, done: false };
  return (
    <View>
      <Label>എന്ത് ഓർമ്മിപ്പിക്കണം?</Label>
      <Input value={title} onChangeText={setTitle} placeholder="ഉദാ: കറന്റ് ബിൽ അടയ്ക്കുക" accessibilityLabel="റിമൈൻഡർ" autoFocus={!reminder} />
      <Label>ആവർത്തനം</Label>
      <Choices value={repeat} onChange={setRepeat} options={[
        { id: 'none', label: 'ഒരിക്കൽ' }, { id: 'daily', label: 'ദിവസവും' }, { id: 'weekly', label: 'ആഴ്ചതോറും' }, { id: 'monthly', label: 'മാസംതോറും' },
      ]} />
      <Label>സമയം</Label>
      <DateField value={at} mode={repeat === 'daily' ? 'time' : 'datetime'} onChange={setAt} />
      <P style={{ marginTop: 8, color: late ? C.bad : C.soft }}>{late ? 'കഴിഞ്ഞുപോയ സമയമാണ്' : formatReminder(value)}</P>
      {repeat === 'monthly' && new Date(at).getDate() > 28 && <P style={{ color: C.warnInk }}>ഈ തീയതി ഇല്ലാത്ത മാസങ്ങളിൽ ഓർമ്മിപ്പിക്കില്ല.</P>}
      <View style={{ height: 20 }} />
      <Button title="സേവ് ചെയ്യുക" disabled={!title.trim() || late} onPress={() => onSave(value)} />
      {onDelete && <Button kind="bad" title="ഡിലീറ്റ് ചെയ്യുക" onPress={onDelete} />}
    </View>
  );
}
