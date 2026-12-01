#!/usr/bin/env node
// One-off (2026-12): move the photos of existing open grading_queue / reports items into their media side doc
// (see src/utils/submissionMedia.js). Dry run unless --apply. Run only after the media rules are in the console.
import { readFileSync } from "fs";
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
initializeApp({ credential: cert(JSON.parse(readFileSync("/Users/andrewkim/Downloads/sapere-fe23e-firebase-adminsdk-fbsvc-dffb22a1c2.json", "utf8"))) });
const db = getFirestore();
const APPLY = process.argv.includes("--apply");
const FIELDS = { grading_queue: ["answerImages", "answerImage"], reports: ["workingOutPages", "sketchDataUrl", "workingOut"] };
const has = (v) => (Array.isArray(v) ? v.some(Boolean) : Boolean(v));
for (const [col, fields] of Object.entries(FIELDS)) {
  const snap = await db.collection(col).get();
  let moved = 0, bytes = 0;
  for (const d of snap.docs) {
    const x = d.data();
    if (x.mediaSplit) continue;
    const media = {}, light = {};
    for (const f of fields) if (has(x[f])) { media[f] = x[f]; light[f] = Array.isArray(x[f]) ? [] : null; }
    if (!Object.keys(media).length) continue;
    moved += 1; bytes += JSON.stringify(media).length;
    if (APPLY) {
      const b = db.batch();
      b.set(d.ref.collection("media").doc("images"), media);
      b.update(d.ref, { ...light, mediaSplit: true });
      await b.commit();
    }
  }
  console.log(col, "docs", snap.size, "with photos", moved, "photo KB", Math.round(bytes / 1024), APPLY ? "moved" : "(dry run)");
}
