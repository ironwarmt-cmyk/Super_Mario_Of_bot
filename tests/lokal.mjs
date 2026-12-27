import assert from "node:assert"; import fs from "node:fs";
import { teczkaPdf, ODBIOR, WZORY, zdjeciaZ, tierOf, lokalHandler } from "../lib/lokal.js";
const L=globalThis.JBLokal;
for(const typ of Object.keys(L.TYPY)) for(const lokal of ["nowy","przejmuje",""]) for(const alkohol of ["tak","nie"]) for(const wynos of ["tak","nie"]){
  const a={typ,lokal,alkohol,wynos,data:"2027-04-01"},k=L.kroki(a),ids=k.map(x=>x.id),d=L.dokumenty(a).map(x=>x.id);
  assert(new Set(ids).size===ids.length); assert(ids.includes("wniosek")); assert.equal(ids.includes("bdo"),false); assert.equal(d.includes("bdo"),wynos==="tak");
  assert.equal(ids.includes("alkohol"),alkohol==="tak"&&typ!=="dom"); assert.equal(ids.includes("kontrola"),typ!=="dom");
  if(alkohol==="tak"&&typ!=="dom")assert(ids.indexOf("alkohol")>ids.indexOf("decyzja"));
  k.forEach(x=>assert(x.prawo[1].startsWith("https://")));
}
assert.equal(L.data(L.dzien("2027-04-01",14)),"18 marca 2027");
assert.equal(ODBIOR.length,24); assert.equal(WZORY.length,12);
const c=L.czysc({a:{typ:"<x>",nazwa:"A".repeat(500)},dok:{zzz:"mam",ghp:"mam"},probny:{o1:"tak",evil:"tak"}}); assert.equal(c.a.typ,"");assert.equal(c.a.nazwa.length,80);assert.deepEqual(c.dok,{ghp:"mam"});assert.deepEqual(c.probny,{o1:"tak"});
assert.equal(zdjeciaZ([{id:"orzeczenia",img:"data:image/jpeg;base64,AAAA"},{id:"lokal",img:"javascript:1"}]).length,0);
assert.equal(tierOf({status:"active",period_end:"2020-01-01",quality_plans:{tier_rank:3}}),0);
const b=await teczkaPdf({a:{typ:"kawiarnia",lokal:"nowy",alkohol:"tak",wynos:"tak",data:"2027-04-01",nazwa:"Kawiarnia Łąka",miasto:"Żory"},dok:{lokal:"mam",ghp:"mam",woda:"nd",haccp:"nie"},kroki:{lokal:1}},[]);
console.log("OK, PDF",b.length);
