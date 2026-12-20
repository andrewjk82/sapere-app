// Register printed papers on a student's profile as homework (so the teacher can mark wrong questions in the app).
// usage: node tools/test-paper/assignPaper.mjs <studentUid> <manifest.json> [...]   (manifests: out/*.manifest.json)
// Writes only homeworkPapers.<key>; an already-assigned paper is left untouched (never overwrites marks).
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { readFileSync } from 'fs';
const [uid, ...files] = process.argv.slice(2);
if (!uid || !files.length) throw new Error('usage: assignPaper.mjs <uid> <manifest.json>...');
initializeApp({ credential: cert(JSON.parse(readFileSync(new URL('../../.secrets/sapere-fe23e-firebase-adminsdk-fbsvc-d9dd93623b.json', import.meta.url), 'utf8'))) });
const ref = getFirestore().collection('users').doc(uid);
const have = (await ref.get()).data()?.homeworkPapers || {};
for (const f of files) {
  const { key, ...paper } = JSON.parse(readFileSync(f, 'utf8'));
  if (have[key]) { console.log('already assigned, skipped:', key); continue; }
  await ref.update({ [`homeworkPapers.${key}`]: paper });
  console.log('assigned', key, paper.qs.length, 'questions');
}
