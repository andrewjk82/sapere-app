// NSW test dates shown on the Schedule calendar and the student Dashboard. OC and Selective test dates come from
// examDates.js; the rest is added here. Add the next year once the Department / ACARA publish it.
// Checked 2026-12-20. Outcomes are only announced by month (Aug / Sep), so they have no calendar day.
import { PLACEMENT_TESTS, yearNumberOf, daysUntil } from './examDates';

const EXTRA = { 2027: { naplan: ['2027-03-10', '2027-03-22'], changeChoices: '2027-06-25' } };

const EVENTS = Object.entries(EXTRA).flatMap(([y, extra]) => {
  const year = Number(y);
  const placement = Object.values(PLACEMENT_TESTS).flatMap((t) => {
    const d = t.dates[year];
    if (!d) return [];
    const who = { year, who: t.short, levels: [t.testYearLevel] };
    return [
      { ...who, label: 'applications open', start: d.applyOpen },
      { ...who, label: 'applications close', start: d.applyClose },
      { ...who, label: 'adjustment requests close', start: d.applyClose },
      { ...who, label: 'test', start: d.start, end: d.end },
      { ...who, label: 'make-up test', start: d.makeup },
      { ...who, label: 'last day to change school choices', start: extra.changeChoices },
    ];
  });
  return [...placement, { year, who: 'NAPLAN', label: '', levels: [3, 5, 7, 9], start: extra.naplan[0], end: extra.naplan[1] }];
});

/** Events for one student (by the school year they will be in when it happens), or all of them when profile is null.
 *  Events that differ only by test (Selective / OC on the same day) are one entry. */
export const keyDatesFor = (profile, now = new Date()) => {
  const level = profile ? yearNumberOf(profile) : null;
  if (profile && level == null) return [];
  const merged = new Map();
  EVENTS.filter((e) => !profile || e.levels.includes(level + (e.year - now.getFullYear()))).forEach((e) => {
    const key = `${e.label}|${e.start}|${e.end || ''}`;
    const m = merged.get(key);
    if (m) m.whos.push(e.who);
    else merged.set(key, { key, label: e.label, start: e.start, end: e.end || e.start, whos: [e.who] });
  });
  return [...merged.values()]
    .map((e) => ({ ...e, title: `${e.whos.join(' & ')} ${e.label}`.trim(), daysLeft: daysUntil(e.start, now) }))
    .sort((a, b) => a.start.localeCompare(b.start));
};

/** Events on one calendar day; a test window covers its weekdays. */
export const keyDatesOn = (events, iso) => {
  const day = new Date(`${iso}T00:00:00`).getDay();
  return events.filter((e) => iso >= e.start && iso <= e.end && (e.start === e.end || (day !== 0 && day !== 6)));
};
