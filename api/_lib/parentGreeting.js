/* One-time welcome letter to a student's parents (English / Korean). Pure: returns { subject, html }.
   Table layout + inline styles only (Gmail / Outlook safe). The learning loop is a hosted PNG
   (public/email/loop-{lang}.png, drawn by tools/email/greeting_loop.py); its alt text says the same in words. */
const esc = (s) => String(s ?? '').replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));

const SANS = "-apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo','Malgun Gothic','Segoe UI',Helvetica,Arial,sans-serif";
const SERIF = "'AppleMyungjo','Nanum Myeongjo',Batang,Georgia,serif";
const SCRIPT = "'Snell Roundhand','Savoye LET','Segoe Script',cursive";
const INK = '#262b33';
const BLUE = '#1f3a8a';
const RULE = '#d9d9d6';
const LOGO = 'https://sapere-app.vercel.app/logo.png';
const LOOP = 'https://sapere-app.vercel.app/email';
const PHONE = '0413 197 099';

const STR = {
  en: {
    subject: (n) => `[Secret Study] Welcome from Andrew Kim: ${n}'s maths lessons`,
    title: (n) => `I look forward to<br>${n}'s first lesson.`,
    hello: 'Dear parent or guardian,',
    intro: (n) => `My name is Andrew Kim and I will be teaching ${n} maths. Thank you for trusting me with ${n}'s learning. I would like to explain how we will work together.`,
    flowHead: 'How the lessons work',
    loopAlt: 'Weekly loop: lesson (one year ahead: concepts and practice), homework, marking and online feedback from me personally, mistake notes (redo what went wrong), daily practice (revision of the previous year), then the next lesson.',
    points: [
      ['Lessons', 'We work one year ahead, learning the concepts and practising them.'],
      ['Feedback', 'I mark the work myself and give my feedback online.'],
      ['Mistake notes', 'Questions missed in homework and practice are saved and reviewed again.'],
      ['Daily practice', 'Revises the previous year, so earlier skills stay strong.'],
    ],
    studyHead: 'Online self-study room',
    study: (n) => `Every evening from 7:30 to 10:30 PM I open a Zoom study room. ${n} can drop in to do homework or revision. Joining is entirely voluntary: students come when they choose. The link is emailed before it starts.`,
    groupHead: 'Group classes',
    group: [
      ['Length', '2 hours per class'],
      ['Timed practice', '4 different sections of 25–40 questions each, completed within a time limit'],
      ['Monthly test', 'One test every month'],
    ],
    groupAsk: (n) => `If you would like ${n} to join a group class, please get in touch with me.`,
    mailHead: 'What you will receive every week',
    mailIntro: (n) => `Each week I will email you a report on ${n}'s learning. You do not need to log in to anything.`,
    mail: [
      ['Lessons', 'Dates, times and the topics we covered'],
      ['Homework', 'What was set, whether it was handed in, and marks'],
      ['Online practice', 'Days practised, questions answered, accuracy and study time'],
      ['Test scores', 'Results of any test recorded that week'],
      ['Textbook progress', 'How far through the book we are'],
      ['Next week', 'The next lesson, anything due and what to focus on'],
    ],
    contactHead: 'Contact me any time',
    contact: (n) => `If you have a question, or there is something about how ${n} learns best that I should know, please call or text me, or simply reply to this email.`,
    phone: 'Phone', email: 'Email', reply: 'Reply to this email',
    thanks: 'Kind regards,',
    role: 'Secret Study · North Sydney NSW',
  },
  ko: {
    subject: (n) => `[Secret Study] Andrew Kim 선생님의 인사: ${n} 학생의 수학 수업`,
    title: (n) => `${n}의 첫 수업을<br>기다리고 있습니다.`,
    hello: '학부모님, 안녕하세요.',
    intro: (n) => `${n} 학생의 수학 수업을 맡게 된 Andrew Kim입니다. 아이의 공부를 믿고 맡겨 주셔서 감사합니다. 앞으로 어떻게 함께할지 말씀드립니다.`,
    flowHead: '수업은 이렇게 진행됩니다',
    loopAlt: '학습 루프: 수업(한 학년 앞선 과정, 개념 학습과 연습) → 숙제 → 채점과 피드백(선생님이 직접 온라인으로) → 오답노트(틀린 문제 복습) → 매일 연습(이전 학년 복습) → 다음 수업',
    points: [
      ['수업', '한 학년 앞선 과정의 개념을 배우고 연습합니다.'],
      ['채점과 피드백', '선생님이 직접 채점하고 온라인으로 피드백을 드립니다.'],
      ['오답노트', '숙제와 문제 풀이에서 틀린 것은 오답노트로 다시 복습합니다.'],
      ['매일 연습', '이전 학년 과정을 복습해 기초를 유지합니다.'],
    ],
    studyHead: '온라인 자습',
    study: (n) => `매일 저녁 7:30부터 10:30까지 Zoom 자습실을 엽니다. ${n} 학생은 들어와서 숙제나 복습을 할 수 있고, 참여는 의무가 아니라 학생의 자율에 맡깁니다. 접속 링크는 시작 전에 이메일로 안내됩니다.`,
    groupHead: '그룹 수업',
    group: [
      ['수업 시간', '한 번에 2시간'],
      ['시간 제한 연습', '4가지 다른 섹션을 섹션마다 25~40문제씩, 정해진 시간 안에 풉니다.'],
      ['월간 시험', '한 달에 한 번 시험을 봅니다.'],
    ],
    groupAsk: () => '그룹 수업을 원하시면 저에게 연락해 주세요.',
    mailHead: '매주 이메일로 받아 보시는 내용',
    mailIntro: (n) => `${n}의 학습 리포트를 매주 이메일로 보내 드립니다. 따로 로그인하실 필요는 없습니다.`,
    mail: [
      ['수업', '수업 날짜와 시간, 배운 단원'],
      ['숙제', '숙제 내용, 제출 여부, 채점 결과'],
      ['온라인 연습', '연습한 날, 푼 문제 수, 정답률, 공부 시간'],
      ['시험 점수', '수업에서 본 시험이 있는 주에 점수를 알려 드립니다.'],
      ['교재 진도', '교재를 어디까지 공부했는지'],
      ['다음 주', '다음 수업, 마감 숙제와 집중할 부분'],
    ],
    contactHead: '언제든지 연락해 주세요',
    contact: (n) => `궁금한 점이 있거나 ${n}에 대해 제가 알아야 할 것이 있으면, 전화나 문자를 주시거나 이 메일에 답장해 주세요.`,
    phone: '전화', email: '이메일', reply: '이 메일에 답장',
    thanks: '감사합니다.',
    role: 'Secret Study · North Sydney NSW',
  },
};

export function buildParentGreeting({ lang = 'en', name, replyTo = '' }) {
  const L = STR[lang] || STR.en;
  const first = String(name || '').trim().split(/\s+/)[0] || (lang === 'ko' ? '아이' : 'your child');
  const n = esc(first);
  const subject = L.subject(first);
  const T = '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"';
  const p = (t, mb = 18) => `<p style="margin:0 0 ${mb}px;">${t}</p>`;
  const head = (t) => `<div style="margin:38px 0 16px;padding-bottom:8px;border-bottom:1px solid ${INK};font-family:${SERIF};font-size:19px;">${t}</div>`;

  const points = L.points.map(([k, v]) => `<tr><td class="when" width="118" valign="top" style="width:118px;padding:5px 10px 5px 0;font-weight:800;color:${BLUE};">${k}</td><td valign="top" style="padding:5px 0;">${v}</td></tr>`).join('');
  const group = L.group.map(([k, v]) => `<tr><td class="when" width="118" valign="top" style="width:118px;padding:11px 10px 11px 0;border-bottom:1px solid ${RULE};font-weight:800;">${k}</td><td valign="top" style="padding:11px 0;border-bottom:1px solid ${RULE};">${v}</td></tr>`).join('');
  const loop = `<img src="${LOOP}/loop-${lang === 'ko' ? 'ko' : 'en'}.png" width="480" alt="${esc(L.loopAlt)}" style="display:block;width:100%;max-width:480px;height:auto;margin:0 auto 14px;border:0;">`;
  const mail = L.mail.map(([k, v]) => `<tr><td class="when" width="118" valign="top" style="width:118px;padding:11px 10px 11px 0;border-bottom:1px solid ${RULE};font-weight:800;">${k}</td><td valign="top" style="padding:11px 0;border-bottom:1px solid ${RULE};">${v}</td></tr>`).join('');
  const mailLink = replyTo ? `<a href="mailto:${esc(replyTo)}" style="color:${BLUE};">${esc(replyTo)}</a>` : L.reply;

  const html = `<!DOCTYPE html><html lang="${lang === 'ko' ? 'ko' : 'en'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light"><title>${esc(subject)}</title>
<style>@media only screen and (max-width:520px){.sheet{padding:30px 20px !important;}.outer{padding:0 !important;}.when{width:76px !important;}.title{font-size:25px !important;}}</style></head>
<body bgcolor="#e9e9e6" style="margin:0;padding:0;background:#e9e9e6;font-family:${SANS};word-break:keep-all;">
${T} bgcolor="#e9e9e6" style="background:#e9e9e6;"><tr><td class="outer" align="center" style="padding:24px 12px;">
${T} bgcolor="#ffffff" style="max-width:600px;background:#ffffff;"><tr><td class="sheet" style="padding:46px 52px 40px;color:${INK};font-size:15px;line-height:1.85;text-align:left;">
${T}><tr><td valign="middle"><img src="${LOGO}" width="96" height="96" alt="Secret Study logo" style="display:block;margin:-24px 0 -24px -16px;border:0;"></td><td align="right" valign="middle" style="font-family:Georgia,serif;font-style:italic;font-size:22px;">Secret Study</td></tr></table>
<div style="border-top:2px solid ${INK};margin:12px 0 36px;font-size:0;line-height:0;">&nbsp;</div>
<div class="title" style="font-family:${SERIF};font-size:29px;line-height:1.5;margin-bottom:28px;text-align:center;">${L.title(n)}</div>
${p(L.hello)}${p(L.intro(n), 0)}
${head(L.flowHead)}${loop}${T} style="font-size:14px;line-height:1.65;">${points}</table>
${head(L.studyHead)}${p(L.study(n), 0)}
${head(L.groupHead)}${T} style="font-size:14px;line-height:1.65;">${group}</table><p style="margin:14px 0 0;">${L.groupAsk(n)} <a href="tel:+61413197099" style="color:${BLUE};white-space:nowrap;">${PHONE}</a></p>
${head(L.mailHead)}${p(L.mailIntro(n), 8)}${T} style="font-size:14px;line-height:1.65;">${mail}</table>
${head(L.contactHead)}${p(L.contact(n), 14)}
${T} style="background:#f4f5f8;"><tr><td style="padding:14px 18px;line-height:2;"><b>${L.phone}</b>&nbsp;&nbsp;<a href="tel:+61413197099" style="color:${BLUE};">${PHONE}</a><br><b>${L.email}</b>&nbsp;&nbsp;${mailLink}</td></tr></table>
<p style="margin:34px 0 4px;">${L.thanks}</p>
<div style="font-family:${SCRIPT};font-style:italic;font-size:32px;line-height:1.4;color:${BLUE};">Andrew Kim</div>
<div style="margin-top:36px;font-size:12px;color:#8a8d92;">${L.role}</div>
</td></tr></table>
</td></tr></table></body></html>`;
  return { subject, html };
}
