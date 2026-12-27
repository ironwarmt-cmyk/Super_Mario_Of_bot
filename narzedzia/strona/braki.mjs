// Teksty ze skryptów strony, których słownik nie zna. node strona/braki.mjs <index.html>
import {readFileSync as R} from 'fs'; import vm from 'vm'; import ts from 'typescript';
const H=new URL('.',import.meta.url).pathname, g=vm.createContext({}); vm.runInContext(R(H+'../../public/i18n/i18n.js','utf8'),g); vm.runInContext(R(H+'d-site.js','utf8'),g); const tr=vm.runInContext('JBI18n.translator()',g);
const h=R(process.argv[2],'utf8'), out=new Set();
const PL=/\p{L}{3}/u;
const chk=t=>{ t=t.replace(/&nbsp;/g,'\u00a0').replace(/&amp;/g,'&'); if(!/\p{L}{2}/u.test(t)||!PL.test(t)) return; const x=tr(t); if(x===t||/[ąćęłńóśźż]/i.test(x.replace(/Społeczność/g,''))) out.add(t.trim()); };
const str=s=>{ if(/^[#./\w-]*$/.test(s)&&!/[ąćęłńóśźż]/i.test(s)&&!/^[A-ZŻŹ]/.test(s)) return; s.split(/<[^>]*>|<[^>]*$|^[^<]*>/).forEach(chk); for(const m of s.matchAll(/(?:aria-label|placeholder|title|alt)="([^"]+)"/g)) chk(m[1]); };
for(const m of h.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)){ const sf=ts.createSourceFile('x.js',m[1],99,true,ts.ScriptKind.JS); const v=n=>{ if(ts.isRegularExpressionLiteral(n)) return; if(ts.isStringLiteralLike(n)) str(n.text); ts.forEachChild(n,v); }; v(sf); }
console.log(out.size); console.log([...out].join('\n'));
