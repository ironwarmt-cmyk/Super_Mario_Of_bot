// Test kontroli alertów RASFF na prawdziwych zgłoszeniach: node --experimental-strip-types tests/recall-rasff.mjs. Autor: MT
import assert from "node:assert/strict";
import { rasffFacts, gisFields, RASFF_API } from "../supabase/functions/recall-ingest/rasff.ts";
import { readFileSync, existsSync } from "node:fs";
const cache = process.env.RASFF_CACHE && existsSync(process.env.RASFF_CACHE) ? JSON.parse(readFileSync(process.env.RASFF_CACHE, "utf8")) : {};
const get = async (id) => cache[id] || (await fetch(RASFF_API(id))).json();
const EXPECT = { 892414: "reject", 892825: "reject", 893599: "publish", 893079: "publish", 893754: "publish", 888937: "publish" };
for (const [id, want] of Object.entries(EXPECT)) { const f = rasffFacts(await get(id)); assert.equal(f.decision, want, id); }
assert.match(rasffFacts(await get(893599)).fields.sev, /niepoważne/);
if (process.argv[2] === "-v") for (const id of Object.keys(cache)) { const f = rasffFacts(cache[id]); console.log(id, f.decision, f.reason, f.fields); }
const g = gisFields({ batch: "Szczegóły w źródle", firm: "Szczegóły w źródle", why: "poinformowana o prowadzonym przez firmę BIOSHI S.A. wycofywaniu z obrotu" });
assert.equal(g.firm, "BIOSHI S.A."); assert.match(g.batch, /komunikacie GIS/);
console.log("OK");
