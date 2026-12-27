// Buduje stronę jembezpiecznie.com: 8 stron po polsku i 8 po angielsku. Autor: MT
// node narzedzia/strona/buduj.mjs <katalog site>   (site: folder strony pobrany z produkcji, z media/, video/, audio/, og/)
import {readFileSync as R, writeFileSync as W, mkdirSync, copyFileSync, readdirSync} from 'fs'; import {fileURLToPath} from 'url'; import vm from 'vm';
const HERE=fileURLToPath(new URL('.',import.meta.url)), REPO=HERE+'../../', SRC=HERE+'src', OUT=process.argv[2].replace(/\/$/,'');
mkdirSync(OUT+'/i18n',{recursive:true}); copyFileSync(REPO+'public/i18n/i18n.js',OUT+'/i18n/i18n.js'); copyFileSync(HERE+'d-site.js',OUT+'/i18n/d-site.js');
for(const f of readdirSync(HERE+'pliki')) copyFileSync(HERE+'pliki/'+f,OUT+'/'+f); copyFileSync(REPO+'public/quality/przepisy/dane.json',OUT+'/biblioteka.json');
const O='https://jembezpiecznie.com', V='20261227-3';
const tpl=R(SRC+'/index.html','utf8'), pl=JSON.parse(R(SRC+'/pages.json')), en=JSON.parse(R(new URL('./en-meta.json',import.meta.url)));
const g=vm.createContext({console}); vm.runInContext(R(OUT+'/i18n/i18n.js','utf8'),g); vm.runInContext(R(OUT+'/i18n/d-site.js','utf8'),g);
const tr=vm.runInContext('JBI18n.translator()',g);
const pln=s=>s.replace(/(\d[\d ]*(?:[.,]\d+)?)[\s\u00a0]zł(?![\p{L}])/giu,(_,n)=>'PLN\u00a0'+n.replace(',','.'));
const dec=s=>s.replace(/&nbsp;/g,'\u00a0').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
const enc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\u00a0/g,'&nbsp;');
const T=s=>pln(tr(s));
const left=new Set();
const chk=s=>{ if(/[ąćęłńóśźż]/i.test(s)) left.add(s.trim()); return s; };
const plPath={start:'/'}, enPath={start:'/en/'}; for(const k in pl) plPath[pl[k].view]=`/${k}/`; for(const v in en) if(v!=='start') enPath[v]=`/en/${en[v].slug}/`;
const order=['start','wycofania','wiedza','poradniki','biblioteka','asystent','aplikacje','subskrypcja'];
const sort=o=>JSON.stringify(Object.fromEntries(order.map(k=>[k,o[k]])));
const alt=v=>`<link rel="alternate" hreflang="pl" href="${O+plPath[v]}">\n<link rel="alternate" hreflang="en" href="${O+enPath[v]}">\n<link rel="alternate" hreflang="x-default" href="${O+plPath[v]}">`;
const set=(h,re,val)=>{ if(!re.test(h)) throw new Error('brak '+re); return h.replace(re,(m,a,b)=>a+val+b); };
function meta(h,m,url){
  const q=s=>enc(s).replace(/"/g,'&quot;');
  h=set(h,/(<title>).*?(<\/title>)/,q(m.title)); h=set(h,/(rel="canonical" href=")[^"]*(")/,url); h=set(h,/(og:url" content=")[^"]*(")/,url);
  h=set(h,/(og:title" content=")[^"]*(")/,q(m.ogt||m.title)); h=set(h,/(og:description" content=")[^"]*(")/,q(m.ogd||m.desc)); return set(h,/(<meta name="description" content=")[^"]*(")/,q(m.desc)); }
const put=(p,s)=>{ mkdirSync((OUT+p).replace(/[^/]*$/,''),{recursive:true}); W(OUT+p,s); };
const head=(l,v)=>`<script src="/i18n/i18n.js?v=${V}" data-lang="${l}"${l==='en'?' data-dict="site"':''}></script>\n<script>window.JB_EN=${l==='en'};window.JB_T=function(s){return JB_EN?JBI18n.t(s):s;};window.__jbOther=${sort(l==='en'?plPath:enPath)};</script>${v==='start'?'':`\n<meta name="jb-view" content="${v}">`}\n${alt(v)}`;
// polskie
for(const v of order){ const k=v==='start'?null:Object.keys(pl).find(x=>pl[x].view===v);
  let h=tpl.replace('<!--LANG-->',()=>head('pl',v)); if(k) h=meta(h,pl[k],O+plPath[v]);
  h=h.replace('<meta property="og:locale" content="pl_PL">','<meta property="og:locale" content="pl_PL">\n<meta property="og:locale:alternate" content="en_GB">');
  put(v==='start'?'/index.html':`/${k}/index.html`,h); }
// angielskie: tekst i atrybuty tłumaczone od razu w pliku, teksty ze skryptów tłumaczy i18n.js
const ATTR=/(\s(?:placeholder|title|aria-label|alt|data-label|data-q)=)("([^"]*)"|'([^']*)')/g;
const link=u=>{ const m=/^https:\/\/(qasupport|app)\.jembezpiecznie\.com(\/[^?#]*)?(\?[^#]*)?(#.*)?$/.exec(u); if(!m) return u;
  let p=m[2]||'/'; const leg={'/regulamin/':'/en/terms/','/prywatnosc/':'/en/privacy/','/zaufanie/':'/en/trust/'}; if(leg[p]) return `https://qasupport.jembezpiecznie.com${leg[p]}`;
  if(p==='/grupa'||/^\/fonts/.test(p)) return u; return `https://${m[1]}.jembezpiecznie.com${p}${m[3]?m[3]+'&amp;':'?'}lang=en${m[4]||''}`; };
let skip=0;
let body=tpl.replace(/<!--[\s\S]*?-->|<(script|style|svg)\b[\s\S]*?<\/\1>|<(?:"[^"]*"|'[^']*'|[^'">])+>|[^<]+/g,(m,tag)=>{
  if(m.startsWith('<!--')||tag) return m;
  if(m[0]==='<') return m.replace(ATTR,(_,a,q,d,s)=>{ const x=chk(T(dec(d??s))); return a+'"'+enc(x).replace(/"/g,'&quot;')+'"'; }).replace(/(\shref=")(https:[^"]*)"/g,(_,a,u)=>a+link(u)+'"');
  if(!/[\p{L}\d]/u.test(m)) return m; return enc(chk(T(dec(m)))); });
body=body.replace('<html lang="pl">','<html lang="en">').replace('<base href="/">','<base href="/en/">').replace(/window\.__jbPaths=\{[^}]*\}/,()=>'window.__jbPaths='+sort(enPath))
  .replace('<meta property="og:locale" content="pl_PL">','<meta property="og:locale" content="en_GB">\n<meta property="og:locale:alternate" content="pl_PL">').replaceAll('/og/sprawdz-zanim-zjesz.png','/og/check-before-you-eat.png')
  .replace(/<a class="lang-btn"[^>]*>EN<\/a>/,'<a class="lang-btn" id="langBtn" data-no-i18n href="/" hreflang="pl" lang="pl" aria-label="Wersja polska">PL</a>')
  .replace(/<span data-waluta data-no-i18n>.*?<\/span>/g,'<span data-waluta data-no-i18n>PLN</span>').replace(/(<td data-pln="[^"]*">)([\d,]+)/g,(_,a,b)=>a+b.replace(',','.'));
for(const v of order) put(enPath[v]+'index.html',meta(body.replace('<!--LANG-->',()=>head('en',v)),en[v],O+enPath[v]));
put('/en/library.json',R(REPO+'public/quality/przepisy/dane.en.json','utf8'));
put('/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'+order.flatMap(v=>[plPath[v],enPath[v]].map(p=>`  <url><loc>${O+p}</loc><xhtml:link rel="alternate" hreflang="pl" href="${O+plPath[v]}"/><xhtml:link rel="alternate" hreflang="en" href="${O+enPath[v]}"/><xhtml:link rel="alternate" hreflang="x-default" href="${O+plPath[v]}"/><changefreq>${v==='start'||v==='wycofania'?'daily':'weekly'}</changefreq><priority>${v==='start'?'1.0':'0.8'}</priority></url>`)).join('\n')+'\n</urlset>\n');
const e404=R(SRC+'/404.html','utf8').replace('</main>','<div lang="en"><h2 style="font:600 24px/1.2 Georgia,serif;margin:32px 0 8px">This page does not exist</h2><p>The address is out of date or has a mistake in it. You can go to:</p><ul><li><a href="/en/">the home page</a></li><li><a href="/en/recalls/">food recalls</a></li><li><a href="/en/assistant/">the assistant</a></li><li><a href="/en/guides/">guides</a></li></ul></div></main>');
put('/404.html',e404);
console.log('polskie znaki zostały w',left.size,'tekstach'); for(const x of left) console.log(' •',x.slice(0,150));
