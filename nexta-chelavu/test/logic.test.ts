import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../src/logic.ts';

// The SMS texts below are invented examples, not real BBK messages.
const sms = (t: string) => { const p = L.parseSms(t); return [p.type, p.milli, p.cur, p.merchant]; };

test('expense SMS', () => {
  assert.deepEqual(sms('BHD 12.500 debited from your account XX1234 at LULU HYPERMARKET on 12/05/26. Avl Bal BHD 340.120'), ['expense', 12500, 'BHD', 'LULU HYPERMARKET']);
  assert.deepEqual(sms('Your BBK credit card 1234 BHD 5.500 purchase at TALABAT.COM on 01-02'), ['expense', 5500, 'BHD', 'TALABAT.COM']);
  assert.deepEqual(sms('Available balance BHD 1,340.120 after purchase of BHD 1,012.500'), ['expense', 1012500, 'BHD', '']);
  assert.deepEqual(sms('You have spent 3.250 BD at Cafe'), ['expense', 3250, 'BHD', 'Cafe']);
  assert.deepEqual(sms('USD 9.99 charged to your card at NETFLIX'), ['expense', 9990, 'USD', 'NETFLIX']);
  assert.equal(sms('BHD 5.000 debited. Never share your OTP with anyone. Balance is 1234.000')[0], 'expense');
  assert.equal(sms('BHD 5.000 debited from your account and credited to Ali')[0], 'expense');
});
test('SMS that is not an expense', () => {
  assert.equal(sms('Salary BHD 400.000 credited to your account')[0], 'credit');
  assert.equal(sms('BHD 20 transferred to your account from Ali')[0], 'credit');
  assert.equal(sms('Your OTP for BHD 12.500 purchase at TALABAT is 123456')[0], 'ignore');
  assert.equal(sms('123456 is your one time password for BHD 5.000')[0], 'ignore');
  assert.equal(sms('OTP: 4821 for purchase BHD 3.000')[0], 'ignore');
  assert.equal(sms('Transaction of BHD 5.000 declined')[0], 'ignore');
  assert.deepEqual(sms('Welcome to BBK').slice(0, 3), ['unknown', null, null]);
});
test('URL', () => {
  assert.equal(L.smsFromUrl('nextachelavu://add?sms=' + encodeURIComponent('BHD 5 at A&B\n#1 100%')), 'BHD 5 at A&B\n#1 100%');
  assert.equal(L.smsFromUrl('nextachelavu://add?sms=BHD 5 at A&B 100%'), 'BHD 5 at A&B 100%');
  assert.equal(L.smsFromUrl('nextachelavu://add?sms='), null);
  assert.equal(L.smsFromUrl('nextachelavu://other'), null);
});
test('money', () => {
  assert.equal(L.parseAmount('1.234'), 1234);
  assert.equal(L.parseAmount('1,234.5'), 1234500);
  assert.equal(L.parseAmount('1,5'), 1500);
  for (const bad of ['', '0', 'abc', '1.2.3', '-4', '.']) assert.equal(L.parseAmount(bad), null);
  assert.equal(L.formatMoney(1234567, 'BHD'), 'BHD 1,234.567');
  assert.equal(L.formatMoney(12345678500, 'INR'), '₹1,23,45,678.50');
  assert.equal(L.formatMoney(999000, 'INR'), '₹999.00');
});
test('category from speech', () => {
  const cases: Record<string, string | null> = {
    'പെട്രോൾ അടിച്ചു': 'transport', 'പെട്രോള്\u200d അടിച്ചതാണ്': 'transport', 'ഇത് ഭക്ഷണത്തിന്': 'food',
    'വാടക കൊടുത്തു': 'rent', 'കറന്റ് ബിൽ': 'bills', 'Petrol': 'transport', 'LULU HYPERMARKET': 'grocery',
    'room rent': 'rent', 'credit card': null, 'xyz': null, 'മരുന്ന് വാങ്ങി': 'health', 'സ്കൂൾ ഫീസ്': 'education',
  };
  for (const [t, c] of Object.entries(cases)) assert.equal(L.guessCategory(t), c, t);
});
test('month totals keep currencies apart', () => {
  const e = (milli: number, cur: string, cat: string, at: Date) => ({ id: '', milli, cur, cat, note: '', at: +at });
  const r = L.monthTotals([
    e(1000, 'BHD', 'food', new Date(2026, 0, 1)), e(2500, 'BHD', 'rent', new Date(2026, 0, 31, 23, 59)),
    e(500, 'BHD', 'food', new Date(2026, 0, 5)), e(9000, 'INR', 'food', new Date(2026, 0, 5)),
    e(7000, 'BHD', 'food', new Date(2026, 1, 1)),
  ], 2026, 0, 'BHD');
  assert.deepEqual(r, [
    { cur: 'BHD', total: 4000, cats: [{ id: 'rent', milli: 2500 }, { id: 'food', milli: 1500 }] },
    { cur: 'INR', total: 9000, cats: [{ id: 'food', milli: 9000 }] },
  ]);
  assert.deepEqual(L.monthTotals([], 2026, 0, 'INR'), [{ cur: 'INR', total: 0, cats: [] }]);
});
test('notification plan', () => {
  const rem = (id: string, at: number, repeat: L.Repeat = 'none', done = false) => ({ id, title: id, at, repeat, done });
  const debt = (id: string, due: number | null, settled = false) => ({ id, person: 'Ali', milli: 5000, cur: 'BHD', dir: 'toMe' as const, due, note: '', settled });
  const s: L.State = { ...L.emptyState,
    reminders: [rem('past', 5), rem('soon', 20), rem('old-daily', 5, 'daily'), rem('done', 30, 'daily', true)],
    debts: [debt('d', 15), debt('nodate', null), debt('settled', 15, true)] };
  assert.deepEqual(L.planNotifications(s, 10).map((p) => p.id), ['old-daily', 'd', 'soon']);
  assert.equal(L.planNotifications({ ...s, reminders: Array.from({ length: 100 }, (_, i) => rem(`${i}`, 100 + i)) }, 10).length, 60);
});
