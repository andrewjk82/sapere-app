#!/usr/bin/env node
/**
 * searchMisses.mjs — which maths words did students search for and not find?
 *
 * The hero-buddy word search (ConceptSearch.jsx) writes every no-result word to
 * users/{uid}.searchMisses (array, max 50 per student). This reads ONLY the user docs
 * that have that field (a `!= null` filter bills one read per matching doc, not per user)
 * and prints the words ranked by how many different students searched them.
 *
 *   node tools/scripts/searchMisses.mjs            # ranked list
 *   node tools/scripts/searchMisses.mjs --check    # also drop words that the glossary now finds
 *
 * Read-only. Student names are never printed. Clearing the lists is a separate, approved step.
 */
import { readFileSync } from "fs";
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

const SA_PATH = "/Users/andrewkim/Downloads/sapere-fe23e-firebase-adminsdk-fbsvc-dffb22a1c2.json";
initializeApp({ credential: cert(JSON.parse(readFileSync(SA_PATH, "utf8"))) });
const db = getFirestore();

const snap = await db.collection("users").where("searchMisses", "!=", null).select("searchMisses").get();
const byWord = new Map();
for (const d of snap.docs) {
  for (const raw of d.get("searchMisses") || []) {
    const w = String(raw).toLowerCase().trim();
    if (!w) continue;
    byWord.set(w, (byWord.get(w) || 0) + 1);
  }
}

let words = [...byWord];
if (process.argv.includes("--check")) {
  // Approximate the app's matcher: a word is "found" if it appears in any glossary term or definition.
  const text = ["src/data/keyConceptsData.js", "src/data/glossaryExtra.js"].map((f) => readFileSync(f, "utf8").toLowerCase()).join("\n");
  const stop = /\b(what|is|are|does|mean|means|meaning|of|define|explain|about|a|an|the)\b/g;
  words = words.filter(([w]) => {
    const q = w.replace(stop, " ").replace(/\s+/g, " ").trim();
    return q.length < 2 || !text.includes(q);
  });
}
words.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
console.log(`${snap.size} students have misses · ${words.length} distinct words`);
for (const [w, n] of words) console.log(`${String(n).padStart(3)}  ${w}`);
