// An invented journal. No real trades, accounts or people. The app runs on this for every capture.
export const TODAY = '2026-11-13T15:30:00';
export const HERO = { id: 'hero', date: '2026-10-14', title: 'Second push',
  lesson: 'Almost chased it. Waited for the retest, and it came to me.' };
const row = (date, time, symbol, side, title, strategy, r, rating, notes = '') => ({
  id: 's' + date.replaceAll('-', '') + time.replace(':', ''), date, time, symbol, side, qty: 1, entry: '', exit: '', pnl: 0, fees: 0,
  strategy, notes, tags: [], mistakes: [], images: [], rating, risk: '', custom: {}, title, points: '',
  outcome: r > 0 ? 'win' : r < 0 ? 'loss' : 'be', rr: r > 0 ? r : r < 0 ? 1 : 0 });
const T = [
  row('2026-09-21', '09:42', 'NQ', 'Long', 'Opening range', 'Breakout', 1.5, 4, 'Clean open. Took the first pullback.'),
  row('2026-09-23', '10:05', 'ES', 'Short', 'Failed breakout', 'Reversal', -1, 2, 'Mistake: Entered before the candle closed, then had no plan.'),
  row('2026-09-25', '09:50', 'NQ', 'Long', 'Gap hold', 'Breakout', 0.9, 4),
  row('2026-09-28', '11:15', 'EURUSD', 'Short', 'Range top', 'Range', -1, 3),
  row('2026-09-30', '09:47', 'ES', 'Long', 'Trend day', 'Pullback', 1.4, 5, 'Let it work.'),
  row('2026-10-02', '10:20', 'NQ', 'Short', 'Late entry', 'Reversal', -1, 1, 'Mistake: Chased the move after missing the first entry.'),
  row('2026-10-05', '09:55', 'XAUUSD', 'Long', 'Morning retest', 'Pullback', 0.7, 4),
  row('2026-10-06', '13:30', 'ES', 'Short', 'Lunch drift', 'Range', 0, 3, 'Nothing there. Got out flat.'),
  row('2026-10-08', '10:02', 'NQ', 'Long', 'First pullback', 'Pullback', 1.6, 4),
  row('2026-10-09', '09:41', 'ES', 'Long', 'Too early', 'Breakout', -1, 2),
  row('2026-10-12', '10:33', 'EURUSD', 'Long', 'Quiet session', 'Range', 0.8, 3),
  { ...row(HERO.date, '10:12', 'NQ', 'Long', HERO.title, 'Pullback', 1.8, 5, 'Lesson: ' + HERO.lesson), id: HERO.id },
  row('2026-10-15', '09:58', 'ES', 'Short', 'Weak bounce', 'Reversal', -1, 3),
  row('2026-10-19', '10:45', 'NQ', 'Long', 'Higher low', 'Pullback', -1, 4),
  row('2026-10-21', '09:44', 'XAUUSD', 'Short', 'News spike', 'Reversal', -1, 1),
  row('2026-10-22', '11:05', 'ES', 'Long', 'Slow grind', 'Pullback', 0.9, 3),
  row('2026-10-26', '09:52', 'NQ', 'Short', 'Lower high', 'Pullback', 1.2, 4),
  row('2026-10-28', '10:18', 'EURUSD', 'Short', 'Range bottom', 'Range', -1, 2),
  row('2026-10-29', '09:46', 'ES', 'Long', 'Opening drive', 'Breakout', -1, 3),
  row('2026-11-02', '10:08', 'NQ', 'Long', 'Patient entry', 'Pullback', 0.8, 5),
  row('2026-11-04', '09:59', 'XAUUSD', 'Long', 'Clean retest', 'Pullback', 1.1, 4),
  row('2026-11-06', '10:27', 'ES', 'Short', 'Forced trade', 'Range', -1, 1),
  row('2026-11-10', '09:49', 'NQ', 'Long', 'Second chance', 'Pullback', 1.1, 4),
  row('2026-11-12', '10:14', 'ES', 'Long', 'Held the plan', 'Breakout', 0.9, 5),
];
export const NOTES = {
  '2026-09-30': 'Slow start, then one clear trend. Stayed with it.',
  '2026-10-06': 'Flat day. No setup, no problem.',
  '2026-10-08': 'Slept well. Traded slower.',
  [HERO.date]: 'Calm open. One trade, one plan.\nWaited for the retest.',
  '2026-10-21': 'Should have stood aside for the news.',
  '2026-10-26': 'Followed the checklist from start to finish.',
};
export const journal = () => ({ trades: T.map(t => ({ ...t })), notes: { ...NOTES }, settings: {
  unit: 'R', theme: 'dark', accent: '', strategies: ['Breakout', 'Pullback', 'Reversal', 'Range'].map(name => ({ name, rules: '' })) } });
