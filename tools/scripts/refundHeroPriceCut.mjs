#!/usr/bin/env node
// One-off (2026-12-02): hero shop prices were halved (commit 5f869d46). Refund each student the difference on items already owned
// by lowering heroSpent. Dry run unless --apply. Idempotent via heroPriceCutRefund marker.
import { readFileSync } from "fs";
import { execSync } from "child_process";
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
initializeApp({ credential: cert(JSON.parse(readFileSync("/Users/andrewkim/Downloads/sapere-fe23e-firebase-adminsdk-fbsvc-dffb22a1c2.json", "utf8"))) });
const db = getFirestore();
const APPLY = process.argv.includes("--apply");
const parse = (src) => {
  const m = {};
  for (const line of src.split("\n").slice(13, 25)) {
    const g = line.match(/^\s*(\w+):\[/); if (!g) continue;
    for (const x of line.matchAll(/\['([a-z0-9]+)','[^']*',(\d+)\]/g)) m[`${g[1]}:${x[1]}`] = +x[2];
  }
  return m;
};
const oldP = parse(execSync("git show 5f869d46~1:src/utils/pixelHero.js", { encoding: "utf8" }));
const newP = parse(readFileSync("src/utils/pixelHero.js", "utf8"));
const snap = await db.collection("users").where("role", "==", "student").get();
let total = 0, n = 0;
for (const d of snap.docs) {
  const u = d.data();
  if (u.heroPriceCutRefund) continue;
  let refund = 0;
  for (const k of u.heroOwned || []) if (oldP[k] > 0 && newP[k] !== undefined) refund += oldP[k] - newP[k];
  refund = Math.min(refund, Number(u.heroSpent) || 0);
  if (refund <= 0) continue;
  n++; total += refund;
  console.log(d.id.slice(0, 6), "refund", refund, "spent", u.heroSpent, "->", u.heroSpent - refund);
  if (APPLY) await d.ref.update({ heroSpent: u.heroSpent - refund, heroPriceCutRefund: refund });
}
console.log(APPLY ? "applied" : "dry", n, "students", total, "coins");
