#!/usr/bin/env node
// One-off (2026-12-03): study_time_totals.totalSec was overwritten by each flush from 2026-11-27 (mergeFields + increment).
// Raise each total to the sum of that student's daily_stats study time (never lower it), then rebuild the top 10.
// Dry run unless --apply.
import { readFileSync } from "fs";
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
initializeApp({ credential: cert(JSON.parse(readFileSync("/Users/andrewkim/Downloads/sapere-fe23e-firebase-adminsdk-fbsvc-dffb22a1c2.json", "utf8"))) });
const db = getFirestore();
const APPLY = process.argv.includes("--apply");
for (const t of (await db.collection("study_time_totals").get()).docs) {
  const days = await db.collection(`users/${t.id}/daily_stats`).get();
  const sum = days.docs.reduce((n, d) => n + (Number(d.data().studyTimeTotalSec) || 0), 0);
  const now = Number(t.data().totalSec) || 0;
  if (sum <= now) continue;
  console.log(t.id.slice(0, 6), now, "->", sum);
  if (APPLY) await t.ref.update({ totalSec: sum });
}
if (APPLY) {
  const snap = await db.collection("study_time_totals").orderBy("totalSec", "desc").limit(10).get();
  const top10 = snap.docs.map((d) => ({ uid: d.data().uid || d.id, avatarUrl: d.data().avatarUrl || "", hero: d.data().hero || null, totalSec: Number(d.data().totalSec) || 0 }));
  const signature = top10.map((e) => `${e.uid}:${e.totalSec}:${e.hero ? JSON.stringify(e.hero) : ""}`).join("|");
  await db.doc("study_time_leaderboard/top10").set({ version: Date.now(), signature, top10, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
  console.log("top10", top10.map((e) => `${e.uid.slice(0, 6)}:${e.totalSec}`).join(" "));
}
console.log(APPLY ? "applied" : "dry run");
