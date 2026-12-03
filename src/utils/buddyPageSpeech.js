// What the buddy says on each page. Every line carries one real fact from data the app already has on this device
// (coins, next lesson, homework, feedback, Secret Note, where the student left off), so the bubble tells the student
// something useful instead of a generic nudge. No reads: the caller passes what it already holds.
import { OPT } from './pixelHero.js';
import { balanceOf, isOwned, priceOf } from './heroShop.js';
import { loadLastStudy, continueCaption } from './lastStudy.js';

const hash = (str) => {
  let h = 0;
  for (let i = 0; i < str.length; i += 1) h = (Math.imul(31, h) + str.charCodeAt(i)) | 0;
  return Math.abs(h);
};
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

const dayDiff = (dateStr) => {
  if (!dateStr) return null;
  const a = new Date(`${dateStr}T12:00:00`);
  const t = new Date(); t.setHours(12, 0, 0, 0);
  return Number.isNaN(a.getTime()) ? null : Math.round((a - t) / 86400000);
};
const whenWords = (session) => {
  const d = dayDiff(session?.date);
  const time = session?.startTime ? ` at ${session.startTime}` : '';
  if (d === 0) return `today${time}`;
  if (d === 1) return `tomorrow${time}`;
  if (d != null && d > 1 && d < 7) return `on ${new Date(`${session.date}T12:00:00`).toLocaleDateString('en-AU', { weekday: 'long' })}${time}`;
  return session?.date ? `on ${session.date}${time}` : 'soon';
};

// Hero shop facts: the balance, the dearest thing it can buy now, and the nearest thing still out of reach.
const shopFacts = (profile) => {
  const balance = balanceOf(profile);
  const unowned = [];
  Object.keys(OPT).forEach((group) => OPT[group].forEach(([id, name, price]) => {
    if (price > 0 && !isOwned(profile, group, id) && priceOf(group, id) === price) unowned.push({ name, price });
  }));
  const canBuy = unowned.filter((i) => i.price <= balance).sort((a, b) => b.price - a.price);
  const goal = unowned.filter((i) => i.price > balance).sort((a, b) => a.price - b.price)[0] || null;
  return { balance, canBuy, goal, left: unowned.length };
};

const lessonFact = (s) => {
  if (!s) return null;
  const subject = s.subject || 'lesson';
  const hw = s.homework && !s.isHomeworkCompleted;
  return { subject, when: whenWords(s), hw, hwText: hw ? String(s.homework).split('\n')[0].slice(0, 80) : '' };
};

// → [{ mood, eyebrow, msg, sub, cta }] candidates for the page; the caller keeps the one the seed lands on.
const candidates = (tab, c) => {
  const { name, profile, nextSession, unreadFeedback, dueNotes, uid } = c;
  const hi = name ? `${name}, ` : '';
  const lesson = lessonFact(nextSession);
  const out = [];

  if (tab === 'MyHero') {
    const s = shopFacts(profile);
    out.push({ mood: 'idle', eyebrow: 'Your hero', msg: `${hi}you have ${s.balance} coins to spend.`, sub: 'Tap any item to try it on first. Coins only go when you press Buy and wear.' });
    if (s.canBuy[0]) out.push({ mood: 'cheer', eyebrow: 'Hero shop', msg: `${hi}you can afford the ${s.canBuy[0].name} (${s.canBuy[0].price} coins).`, sub: s.canBuy.length > 8 ? 'It is the priciest one you can buy right now. Plenty of cheaper ones too.' : s.canBuy.length > 1 ? `${plural(s.canBuy.length, 'item')} are within budget right now.` : 'It is the only thing within budget right now.' });
    if (s.goal) out.push({ mood: 'hint', eyebrow: 'Saving up', msg: `${s.goal.price - s.balance} more coins and the ${s.goal.name} is yours.`, sub: 'Every Daily Bingo line you finish adds +20 coins.' });
    out.push({ mood: 'hint', eyebrow: 'Tip', msg: 'Pets and wings are the rare ones.', sub: `${plural(s.left, 'item')} left to collect. Look under Pet and Back.` });
  } else if (tab === 'Curriculum') {
    const last = uid ? continueCaption(loadLastStudy(uid)) : '';
    if (last) out.push({ mood: 'hint', eyebrow: 'Curriculum', msg: `${hi}you were last on ${last}.`, sub: 'Open it again and carry on where you left off.' });
    if (lesson) out.push({ mood: 'idle', eyebrow: 'Before class', msg: `${lesson.subject} is ${lesson.when}.`, sub: 'Skim the topic worksheet first, then bring the questions you got stuck on.' });
    out.push({ mood: 'idle', eyebrow: 'Curriculum', msg: 'Each topic has a worksheet and practice questions.', sub: 'Do the worksheet first. The practice questions feel easier afterwards.' });
  } else if (tab === 'Feedback') {
    out.push(unreadFeedback > 0
      ? { mood: 'hint', eyebrow: 'Teacher feedback', msg: `${hi}you have ${plural(unreadFeedback, 'new comment')} from your teacher.`, sub: 'Read them before your next practice. They tell you exactly what to fix.' }
      : { mood: 'idle', eyebrow: 'Teacher feedback', msg: `${hi}no new comments right now.`, sub: 'When your teacher marks a written answer, the comment shows up here.' });
  } else if (tab === 'Class') {
    if (lesson) {
      out.push({ mood: lesson.hw ? 'thinking' : 'idle', eyebrow: 'Class', msg: `${hi}${lesson.subject} is ${lesson.when}.`, sub: lesson.hw ? `Homework to finish: ${lesson.hwText}` : 'Nothing outstanding. Bring any question you are unsure about.' });
    } else {
      out.push({ mood: 'idle', eyebrow: 'Class', msg: `${hi}no class is booked yet.`, sub: 'When your tutor adds one, it shows up here.' });
    }
  } else if (tab === 'StudyTimer') {
    out.push({ mood: 'idle', eyebrow: 'Study timer', msg: 'Short blocks beat long ones.', sub: '25 minutes of focus, 5 off. Phone away, one subject at a time.' });
    if (dueNotes > 0) out.push({ mood: 'hint', eyebrow: 'Good use of a break', msg: `${plural(dueNotes, 'Secret Note question')} ${dueNotes === 1 ? 'is' : 'are'} ready.`, sub: 'A quick review fits nicely into a short break.' });
  } else if (tab === 'TimesTableSprint') {
    out.push({ mood: 'idle', eyebrow: 'Sprint', msg: 'Accuracy first, speed second.', sub: 'A wrong answer costs more time than a slow one. Find a steady rhythm.' });
  } else if (tab === 'Library') {
    out.push({ mood: 'idle', eyebrow: 'Library', msg: 'Looking for something to revise?', sub: 'Pick the topic you found hardest this week and start there.' });
  } else if (tab === 'OcPrep' || tab === 'SelectivePrep' || tab === 'Scholarship') {
    out.push({ mood: 'idle', eyebrow: 'Exam practice', msg: `${hi}one set a day adds up fast.`, sub: 'Do the questions in order, then check the ones you got wrong.' });
    if (dueNotes > 0) out.push({ mood: 'hint', eyebrow: 'Secret Note', msg: `${plural(dueNotes, 'old mistake')} ${dueNotes === 1 ? 'is' : 'are'} waiting for a rematch.`, sub: 'Clear them before the real exam.' });
  } else if (tab === 'Dashboard') {
    if (lesson) out.push({ mood: lesson.hw ? 'thinking' : 'idle', eyebrow: 'Next lesson', msg: `${hi}${lesson.subject} is ${lesson.when}.`, sub: lesson.hw ? `Homework still open: ${lesson.hwText}` : 'No homework outstanding for it. Nice.' });
    if (unreadFeedback > 0) out.push({ mood: 'hint', eyebrow: 'Teacher feedback', msg: `${hi}${plural(unreadFeedback, 'new comment')} from your teacher.`, sub: 'Open Feedback to read it.', cta: { label: 'Read feedback', tab: 'Feedback' } });
    const s = shopFacts(profile);
    if (s.canBuy[0]) out.push({ mood: 'cheer', eyebrow: 'Hero shop', msg: `${hi}you have ${s.balance} coins. The ${s.canBuy[0].name} is ${s.canBuy[0].price}.`, sub: 'Go and dress your hero.', cta: { label: 'Visit the shop', tab: 'MyHero' } });
    else if (s.goal) out.push({ mood: 'hint', eyebrow: 'Saving up', msg: `${s.goal.price - s.balance} coins to go for the ${s.goal.name}.`, sub: 'Daily Bingo lines pay +20 coins each.' });
  }
  return out;
};

// Pages with their own rich speech elsewhere (Schedule, Challenge, ExamPrep) are not handled here.
export const buildPageSpeech = (tab, ctx = {}, seed = '') => {
  const list = candidates(tab, ctx);
  if (!list.length) return null;
  const i = hash(`${tab}-${seed}`) % list.length;
  const pick = list[i];
  return { cta: null, ...pick, key: `pg-${tab}-${i}-${seed}` };
};

// Tabs that get page speech even while practice is still unfinished (the coaching nag would drown them out).
export const PAGE_SPEECH_TABS = new Set(['MyHero', 'Curriculum', 'Feedback', 'Class', 'StudyTimer', 'TimesTableSprint', 'Library', 'OcPrep', 'SelectivePrep', 'Scholarship']);
