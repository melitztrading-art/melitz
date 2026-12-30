// Pure logic only (no React Native imports) so it can be tested with plain Node.

/** Money is stored as integer thousandths, because BHD has 3 decimals. */
export type Expense = { id: string; milli: number; cur: string; cat: string; note: string; at: number; sms?: string };
export type Pending = { id: string; milli: number | null; cur: string; merchant: string; sms: string; at: number };
export type Debt = {
  id: string; person: string; milli: number; cur: string;
  dir: 'toMe' | 'byMe'; due: number | null; note: string; settled: boolean;
};
export type Repeat = 'none' | 'daily' | 'weekly' | 'monthly';
export type Reminder = { id: string; title: string; at: number; repeat: Repeat; done: boolean };
export type State = {
  cur: 'BHD' | 'INR'; expenses: Expense[]; pending: Pending[]; debts: Debt[]; reminders: Reminder[];
};
export const emptyState: State = { cur: 'BHD', expenses: [], pending: [], debts: [], reminders: [] };

// ---------- money ----------
export function parseAmount(text: string): number | null {
  let t = text.trim().replace(/\s/g, '');
  if (/^\d+,\d{1,2}$/.test(t)) t = t.replace(',', '.'); // decimal comma keyboards
  t = t.replace(/,/g, '');
  if (!/^(\d+\.?\d*|\.\d+)$/.test(t)) return null;
  const milli = Math.round(Number(t) * 1000);
  return Number.isSafeInteger(milli) && milli > 0 ? milli : null;
}
const decimals = (cur: string) => (['BHD', 'KWD', 'OMR'].includes(cur) ? 3 : 2);
export function plainAmount(milli: number, cur: string): string {
  // Never hide a digit the user typed, e.g. 1.255 in a 2-decimal currency.
  return (milli / 1000).toFixed(milli % 10 ? 3 : decimals(cur));
}
export function formatMoney(milli: number, cur: string): string {
  const [whole, frac] = plainAmount(milli, cur).split('.');
  const grouped = cur === 'INR'
    ? whole.replace(/(\d)(?=(\d\d)*\d{3}$)/g, '$1,')
    : whole.replace(/(\d)(?=(\d{3})+$)/g, '$1,');
  return `${cur === 'INR' ? '₹' : cur + ' '}${grouped}.${frac}`;
}

// ---------- categories ----------
export type Category = { id: string; label: string; icon: string; color: string; words: string[] };
export const CATEGORIES: Category[] = [
  { id: 'food', label: 'ഭക്ഷണം', icon: '🍛', color: '#E07A2F', words: ['ഭക്ഷണ', 'ഹോട്ടൽ', 'റെസ്റ്റോറന്റ്', 'ചായ', 'കാപ്പി', 'ഊണ്', 'ബിരിയാണി', 'ഫുഡ്', 'food', 'hotel', 'restaurant', 'cafe', 'coffee', 'tea', 'chaya', 'bhakshanam', 'lunch', 'dinner', 'breakfast', 'biriyani', 'biryani', 'talabat', 'jahez', 'kfc', 'mcdonalds', 'pizza', 'cafeteria'] },
  { id: 'grocery', label: 'പലചരക്ക്', icon: '🛒', color: '#4C9A52', words: ['പലചരക്ക്', 'പച്ചക്കറി', 'മീൻ', 'ഇറച്ചി', 'ചിക്കൻ', 'പാൽ', 'സൂപ്പർമാർക്കറ്റ്', 'ഗ്രോസറി', 'grocery', 'groceries', 'supermarket', 'hypermarket', 'vegetables', 'fish', 'meat', 'milk', 'lulu', 'carrefour', 'palacharakku', 'pachakkari', 'cold store'] },
  { id: 'transport', label: 'യാത്ര / പെട്രോൾ', icon: '🚗', color: '#2F78C4', words: ['യാത്ര', 'പെട്രോൾ', 'ടാക്സി', 'ബസ്', 'വണ്ടി', 'കാർ', 'പാർക്കിംഗ്', 'വിമാന', 'ടിക്കറ്റ്', 'petrol', 'fuel', 'bapco', 'taxi', 'uber', 'careem', 'bus', 'car', 'parking', 'vandi', 'yathra', 'travel', 'flight', 'ticket'] },
  { id: 'rent', label: 'വാടക', icon: '🏠', color: '#8A5BB5', words: ['വാടക', 'റെന്റ്', 'rent', 'vadaka', 'room rent', 'flat rent', 'house rent'] },
  { id: 'bills', label: 'ബില്ലുകൾ', icon: '💡', color: '#C79A1B', words: ['ബിൽ', 'കറന്റ്', 'വൈദ്യുതി', 'വെള്ളം', 'ഇന്റർനെറ്റ്', 'റീചാർജ്', 'ഫോൺ', 'bill', 'electricity', 'current', 'water', 'internet', 'recharge', 'phone', 'batelco', 'stc', 'zain', 'ewa'] },
  { id: 'health', label: 'ആരോഗ്യം', icon: '💊', color: '#D14B5A', words: ['ആരോഗ്യ', 'മരുന്ന്', 'ആശുപത്രി', 'ഡോക്ടർ', 'ഫാർമസി', 'medicine', 'hospital', 'doctor', 'pharmacy', 'clinic', 'medical', 'marunnu'] },
  { id: 'shopping', label: 'ഷോപ്പിംഗ്', icon: '🛍️', color: '#C2559D', words: ['ഷോപ്പിംഗ്', 'ഷോപ്പിങ്', 'വസ്ത്ര', 'തുണി', 'ഡ്രസ്', 'ചെരിപ്പ്', 'shopping', 'dress', 'clothes', 'shoes', 'thuni', 'amazon', 'mall'] },
  { id: 'transfer', label: 'പണം അയച്ചത്', icon: '💸', color: '#2C9C96', words: ['പണം അയച്ച', 'അയച്ചു', 'അയച്ചത്', 'ട്രാൻസ്ഫർ', 'transfer', 'remittance', 'exchange', 'ayachu', 'benefit'] },
  { id: 'education', label: 'വിദ്യാഭ്യാസം', icon: '📚', color: '#5667C9', words: ['വിദ്യാഭ്യാസ', 'സ്കൂൾ', 'ഫീസ്', 'പുസ്തക', 'കോളേജ്', 'school', 'fees', 'college', 'book', 'books', 'tuition'] },
  { id: 'fun', label: 'വിനോദം', icon: '🎬', color: '#7A6A5C', words: ['വിനോദ', 'സിനിമ', 'കളി', 'movie', 'cinema', 'netflix', 'game', 'entertainment', 'youtube'] },
  { id: 'other', label: 'മറ്റുള്ളവ', icon: '📌', color: '#75808A', words: ['മറ്റുള്ള', 'other'] },
];
export const categoryOf = (id: string) => CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[CATEGORIES.length - 1];

/** Old-style chillu (consonant + virama + ZWJ) and atomic chillu look the same but differ in code points. */
function normalize(s: string): string {
  const chillu: Record<string, string> = { 'ണ': 'ൺ', 'ന': 'ൻ', 'ര': 'ർ', 'ല': 'ൽ', 'ള': 'ൾ' };
  return s.normalize('NFC').replace(/([ണനരലള])്\u200d/g, (_, c) => chillu[c]).replace(/[\u200b-\u200d]/g, '').toLowerCase();
}
/** Longest matching keyword wins. English words match whole words; Malayalam ones match the start of a word, so inflections work. */
export function guessCategory(text: string): string | null {
  const t = ` ${normalize(text).replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')} `;
  let best: { id: string; len: number } | null = null;
  for (const c of CATEGORIES) for (const raw of c.words) {
    const w = normalize(raw);
    const hit = t.includes(/^[a-z ]+$/.test(w) ? ` ${w} ` : ` ${w}`);
    if (hit && w.length > (best?.len ?? 0)) best = { id: c.id, len: w.length };
  }
  return best?.id ?? null;
}

// ---------- bank SMS ----------
/** Everything after sms= is the message, so an unencoded & or # in it does not cut it short. */
export function smsFromUrl(url: string): string | null {
  const m = /^nextachelavu:\/\/\/?add\/?\?sms=([\s\S]*)$/i.exec(url);
  if (!m) return null;
  let text = m[1];
  try { text = decodeURIComponent(text); } catch { /* a raw % in unencoded text: keep as is */ }
  return text.trim().slice(0, 2000) || null;
}

export type ParsedSms = { type: 'expense' | 'credit' | 'ignore' | 'unknown'; milli: number | null; cur: string | null; merchant: string };
const CUR = 'BHD|BD|INR|Rs\\.?|₹|USD|US\\$|AED|SAR|KWD|QAR|OMR|EUR|GBP';
const NUM = '\\d[\\d,]*(?:\\.\\d+)?';
const curCode = (c: string) => {
  const u = c.toUpperCase();
  return u === 'BD' ? 'BHD' : /^(RS\.?|₹)$/.test(u) ? 'INR' : u === 'US$' ? 'USD' : u;
};
export function parseSms(sms: string): ParsedSms {
  let amount: { milli: number; cur: string } | null = null;
  // Currency-first is tried on the whole text first, so "card 1234 BHD 5.500" is not read as 1234.
  for (const [re, ci, ni] of [
    [new RegExp(`(?<![A-Za-z])(${CUR})\\s*[:.]?\\s*(${NUM})`, 'gi'), 1, 2],
    [new RegExp(`(?<![\\d.,])(${NUM})\\s*(${CUR})(?![A-Za-z])`, 'gi'), 2, 1],
  ] as [RegExp, number, number][]) {
    let from = 0;
    for (const m of sms.matchAll(re)) {
      const before = sms.slice(Math.max(from, m.index - 40), m.index);
      from = m.index + m[0].length;
      if (/\b(bal|balance|limit|avl|avail|available)\b/i.test(before)) continue;
      const milli = parseAmount(m[ni]);
      if (milli) { amount = { milli, cur: curCode(m[ci]) }; break; }
    }
    if (amount) break;
  }

  const isOtp = /\b(otp|one[- ]time (?:password|passcode|pin)|verification code|passcode)\b[\s\S]*?\b(?:is\s*:?|:)\s*\d{4,8}(?![.,]?\d)/i.test(sms)
    || /\b(?:otp|passcode|code)\s*:?\s*\d{4,8}(?![.,]?\d)/i.test(sms)
    || /\b\d{4,8}\s+is\s+(?:your|the)\b[^.]*\b(?:otp|code|password|passcode)\b/i.test(sms);
  const failed = /\b(declined|unsuccessful|failed|insufficient|rejected)\b/i.test(sms);
  const spent = /\b(debited|purchased?|spent|withdraw(?:n|al)?|charged|paid)\b/i.test(sms);
  const credit = /\b(credited|received|deposited|refund(?:ed)?|salary|reversed)\b/i.test(sms)
    || /\btransfer(?:red)?\s+(?:in)?to your\b/i.test(sms);

  let merchant = '';
  for (const word of ['at', 'to']) {
    const m = new RegExp(`\\b${word}\\s+([^\\n]+?)(?=\\s+(?:on|dated|from|using|with|via|for|ref|avl|avail|available|bal|balance)\\b|[.,;](?:\\s|$)|\\n|$)`, 'i').exec(sms);
    if (m && !/^(your|a\/c|account|card|\d{1,2}[:/-])/i.test(m[1])) { merchant = m[1].trim().slice(0, 40); break; }
  }
  const type = isOtp || failed ? 'ignore' : !amount ? 'unknown' : credit && !spent ? 'credit' : 'expense';
  return { type, milli: amount?.milli ?? null, cur: amount?.cur ?? null, merchant };
}

// ---------- dates ----------
export const MONTHS = ['ജനുവരി', 'ഫെബ്രുവരി', 'മാർച്ച്', 'ഏപ്രിൽ', 'മേയ്', 'ജൂൺ', 'ജൂലൈ', 'ഓഗസ്റ്റ്', 'സെപ്റ്റംബർ', 'ഒക്ടോബർ', 'നവംബർ', 'ഡിസംബർ'];
export const WEEKDAYS = ['ഞായർ', 'തിങ്കൾ', 'ചൊവ്വ', 'ബുധൻ', 'വ്യാഴം', 'വെള്ളി', 'ശനി'];
export const formatDate = (ts: number) => { const d = new Date(ts); return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };
export const formatTime = (ts: number) => {
  const d = new Date(ts);
  return `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')} ${d.getHours() < 12 ? 'AM' : 'PM'}`;
};
export function formatReminder(r: Reminder): string {
  const d = new Date(r.at);
  if (r.repeat === 'daily') return `എല്ലാ ദിവസവും, ${formatTime(r.at)}`;
  if (r.repeat === 'weekly') return `എല്ലാ ${WEEKDAYS[d.getDay()]}, ${formatTime(r.at)}`;
  if (r.repeat === 'monthly') return `എല്ലാ മാസവും ${d.getDate()}-ാം തീയതി, ${formatTime(r.at)}`;
  return `${formatDate(r.at)}, ${formatTime(r.at)}`;
}

// ---------- totals ----------
export type Totals = { cur: string; total: number; cats: { id: string; milli: number }[] };
/** One block per currency; different currencies are never added together. Main currency comes first. */
export function monthTotals(expenses: Expense[], year: number, month: number, mainCur: string): Totals[] {
  const byCur = new Map<string, Map<string, number>>([[mainCur, new Map()]]);
  for (const e of inMonth(expenses, year, month)) {
    if (!byCur.has(e.cur)) byCur.set(e.cur, new Map());
    const cats = byCur.get(e.cur)!;
    cats.set(e.cat, (cats.get(e.cat) ?? 0) + e.milli);
  }
  return [...byCur].map(([cur, cats]) => ({
    cur,
    total: [...cats.values()].reduce((a, b) => a + b, 0),
    cats: [...cats].map(([id, milli]) => ({ id, milli })).sort((a, b) => b.milli - a.milli),
  }));
}
export const inMonth = (expenses: Expense[], year: number, month: number) =>
  expenses.filter((e) => { const d = new Date(e.at); return d.getFullYear() === year && d.getMonth() === month; })
    .sort((a, b) => b.at - a.at);

// ---------- notifications ----------
export type Planned = { id: string; title: string; body: string; at: number; repeat: Repeat };
/** iOS keeps at most 64 pending local notifications per app; repeating ones and the soonest dates get priority. */
export function planNotifications(s: State, now: number, max = 60): Planned[] {
  const out: Planned[] = [];
  for (const r of s.reminders)
    if (!r.done && (r.repeat !== 'none' || r.at > now)) out.push({ id: r.id, title: '🔔 റിമൈൻഡർ', body: r.title, at: r.at, repeat: r.repeat });
  for (const d of s.debts)
    if (!d.settled && d.due && d.due > now) out.push({
      id: d.id, at: d.due, repeat: 'none',
      title: d.dir === 'toMe' ? '💰 പണം കിട്ടാനുണ്ട്' : '💳 പണം കൊടുക്കാനുണ്ട്',
      body: `${d.person} – ${formatMoney(d.milli, d.cur)}`,
    });
  return out.sort((a, b) => Number(a.repeat === 'none') - Number(b.repeat === 'none') || a.at - b.at).slice(0, max);
}
