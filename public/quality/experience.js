(()=>{
const PLAN_RANK={free:0,regular:0,basic:1,pro:2,vip:3};
let currentPlan="free";
let dashboard=null;
let planResolved=false;

const esc=(v="")=>String(v).replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]));
const rank=p=>PLAN_RANK[String(p||"free").toLowerCase()]??0;

// Grupy modułów: Dokumenty i Prawo mają własne podmenu na górze strony.
const GROUPS={
  docs:[["Biblioteka wzorów","/quality/library/"],["Materiały VIP","/quality/vip/"],["Dokumenty dla Twojej firmy","/quality/documents/"]],
  law:[["Przepisy","/quality/przepisy/"],["Weryfikacja etykiety","/quality/etykieta/"],["Alerty dla zakładu","/quality/alerty/"],["Alerty RASFF","/quality/rasff/"]]
};
const groupOf=p=>/\/quality\/(library|vip|documents)\b/.test(p)?"docs":/\/quality\/(przepisy|etykieta|alerty|rasff)\b/.test(p)?"law":"";
function injectNavStyles(){
  if(document.getElementById("qa-nav-style"))return;
  if(!document.querySelector('link[href*="/quality/theme.css"]')){const l=document.createElement("link");l.rel="stylesheet";l.href="/quality/shell.css?v=20261129-2";document.head.appendChild(l)}
  const st=document.createElement("style");st.id="qa-nav-style";
  st.textContent=`.qa-subnav{display:flex;gap:6px;overflow-x:auto;margin:0 0 16px;padding:4px;border:1px solid rgba(143,107,255,.32);border-radius:14px;background:rgba(10,8,22,.55);scrollbar-width:none}.qa-subnav a{flex:1 0 auto;text-align:center;padding:9px 12px;border-radius:10px;color:#bdb4d4;text-decoration:none;font:700 13.5px system-ui,sans-serif;white-space:nowrap}.qa-subnav a[aria-current=page]{color:#fff;background:linear-gradient(100deg,rgba(255,79,216,.22),rgba(88,217,255,.16))}.qa-subnav-k{font:800 11px system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#9b8fc0;margin:0 0 6px}
.qa-more-backdrop{position:fixed;inset:0;z-index:120;background:rgba(5,4,14,.6);display:flex;align-items:flex-end;justify-content:center}.qa-more-backdrop[hidden]{display:none}.qa-more{max-height:calc(100dvh - 24px - env(safe-area-inset-top,0px));overflow:auto;width:min(560px,100%);margin:0 10px calc(10px + env(safe-area-inset-bottom));background:#0d0b1f;border:1px solid rgba(143,107,255,.45);border-radius:22px;padding:12px;box-shadow:0 30px 80px rgba(0,0,0,.6)}.qa-more-head{display:flex;align-items:center;gap:10px;padding:6px 8px 10px}.qa-more-head>b{font-size:17px;color:#fff}.qa-more-plan{margin-left:auto;font-size:12.5px;color:#bdb4d4}.qa-more-plan b{color:#fff}.qa-more-x{background:none;border:0;color:#bdb4d4;font-size:24px;line-height:1;cursor:pointer;padding:4px 8px}.qa-more a{display:flex;align-items:center;gap:12px;padding:12px;border-radius:14px;color:#fff;text-decoration:none}.qa-more a:hover,.qa-more a:focus-visible{background:#ffffff0d}.qa-more a>span{width:36px;height:36px;border-radius:11px;display:flex;align-items:center;justify-content:center;background:rgba(143,107,255,.18);font-size:17px}.qa-more a b{display:block;font-size:15px}.qa-more a small{display:block;color:#a99fc8;font-size:12.5px}`;
  document.head.appendChild(st);
}
// Elementy z data-nie-gb (cena dodatku RASFF) ukrywamy dla Wielkiej Brytanii, gdzie dodatku nie sprzedajemy osobno.
function rynekGb(){const gb=(window.JBMarket||"pl")==="gb";document.querySelectorAll("[data-nie-gb]").forEach(e=>{e.hidden=gb})}
addEventListener("jb-market",rynekGb);if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",rynekGb);else rynekGb();
function injectSubnav(){
  const g=groupOf(location.pathname);if(!g||document.querySelector(".qa-subnav"))return;
  const host=document.querySelector("main")||document.body;
  const box=document.createElement("div");
  box.innerHTML=`<div class="qa-subnav-k">${g==="docs"?"Dokumenty":"Prawo"}</div><nav class="qa-subnav" aria-label="${g==="docs"?"Dokumenty":"Prawo"}">${GROUPS[g].map(([t,h])=>`<a href="${h}"${location.pathname.startsWith(h)?' aria-current="page"':''}>${t}</a>`).join("")}</nav>`;
  host.prepend(box);
  const akt=box.querySelector("[aria-current]"),pas=box.querySelector(".qa-subnav");if(akt&&pas)pas.scrollLeft=akt.offsetLeft-pas.offsetLeft-(pas.clientWidth-akt.offsetWidth)/2;
}
function injectShell(){
  if(document.getElementById("qa-experience-shell"))return;
  const root=document.createElement("div");
  root.id="qa-experience-shell";
  root.innerHTML=`
    <nav class="qa-dock" aria-label="Nawigacja Quality" style="grid-template-columns:repeat(4,1fr)">
      <a href="/app" data-dock="hub"><span>⌂</span><small>Start</small></a>
      <a href="/quality/library/" data-dock="docs"><span>📄</span><small>Dokumenty</small></a>
      <a href="/quality/przepisy/" data-dock="law"><span>§</span><small>Prawo</small></a>
      <a href="#wiecej" data-dock="more" id="qaDockMore" aria-haspopup="dialog" aria-controls="qaMoreSheet"><span>☰</span><small>Więcej</small></a>
    </nav>
    <div class="qa-more-backdrop" id="qaMoreBackdrop" hidden>
      <div class="qa-more" id="qaMoreSheet" role="dialog" aria-modal="true" aria-labelledby="qaMoreTitle">
        <div class="qa-more-head"><b id="qaMoreTitle">Więcej</b><span class="qa-more-plan">Pakiet: <b id="qaDockPlan">FREE</b></span><button type="button" class="qa-more-x" id="qaMoreClose" aria-label="Zamknij">×</button></div>
        <a href="/quality/lokal/"><span>🍽</span><div><b>Mój lokal</b><small>Droga do otwarcia i teczka dokumentów</small></div></a>
        <a href="/quality/zaklad/"><span>🏭</span><div><b>Zakład produkcyjny</b><small>Narzędzia dla działu jakości</small></div></a>
        <a href="/quality/assistant/?specialist=other"><span>✦</span><div><b>Copilot</b><small>Czat ze specjalistami jakości</small></div></a>
        <a href="/quality/training/"><span>▣</span><div><b>Akademia</b><small>Szkolenia, testy, certyfikaty</small></div></a>
        <a href="/quality/emergency/"><span>⏱</span><div><b>Audyt za 7 dni</b><small>Plan dzień po dniu i listy kontrolne</small></div></a>
        <a href="/quality/game/"><span>🐭</span><div><b>Trening audytu</b><small>Gra Myszka Audytorka</small></div></a>
        <a href="/quality/account/"><span>◎</span><div><b>Konto</b><small>Dane, płatności, wylogowanie</small></div></a>
        <a href="/quality/cennik/"><span>zł</span><div><b>Pakiety i ceny</b><small>Co jest w którym pakiecie</small></div></a>
        <a href="/quality/support/"><span>?</span><div><b>Wsparcie</b><small>Zgłoszenia i pomoc</small></div></a>
      </div>
    </div>
    <button class="qa-feedback-fab" id="qaFeedbackFab" type="button" aria-label="Zgłoś problem lub pomysł">✦ Zgłoś uwagę</button>
    <div class="qa-modal-backdrop" id="qaFeedbackBackdrop" hidden>
      <div class="qa-modal" role="dialog" aria-modal="true" aria-labelledby="qaFeedbackTitle">
        <button class="qa-modal-close" id="qaFeedbackClose" type="button">×</button>
        <div class="qa-kicker">QUALITY ASSURANCE SUPPORT</div>
        <h3 id="qaFeedbackTitle">Zgłoś problem albo pomysł</h3>
        <select id="qaFeedbackCategory">
          <option value="technical">Problem techniczny</option>
          <option value="payment">Płatność / dostęp</option>
          <option value="content">Treść / szkolenie / dokument</option>
          <option value="idea">Pomysł na ulepszenie</option>
          <option value="other">Inne</option>
        </select>
        <input id="qaFeedbackSubject" maxlength="180" placeholder="Krótki temat">
        <textarea id="qaFeedbackMessage" maxlength="5000" placeholder="Co kliknąłeś? Co miało się wydarzyć? Co wydarzyło się naprawdę?"></textarea>
        <div class="qa-modal-actions">
          <button class="qa-btn ghost" id="qaFeedbackCancel" type="button">Anuluj</button>
          <button class="qa-btn" id="qaFeedbackSend" type="button">Wyślij</button>
        </div>
        <div class="qa-feedback-status" id="qaFeedbackStatus"></div>
      </div>
    </div>
    <div class="qa-error-drawer" id="qaErrorDrawer" hidden>
      <div>
        <div class="qa-kicker">DIAGNOSTYKA</div>
        <b id="qaErrorTitle">Coś poszło nie tak</b>
        <div class="qa-error-copy" id="qaErrorCopy"></div>
        <div class="qa-error-meta" id="qaErrorMeta"></div>
      </div>
      <div class="qa-error-actions">
        <button type="button" id="qaErrorRetry">Spróbuj ponownie</button>
        <button type="button" id="qaErrorReport">Zgłoś</button>
        <button type="button" id="qaErrorClose">×</button>
      </div>
    </div>
`;
  document.body.appendChild(root);

  injectNavStyles();injectSubnav();
  const mb=document.getElementById("qaMoreBackdrop");
  const mOpen=e=>{e&&e.preventDefault();mb.hidden=false;document.getElementById("qaMoreClose").focus()};
  const mClose=()=>{mb.hidden=true;document.getElementById("qaDockMore").focus()};
  document.getElementById("qaDockMore").onclick=mOpen;
  document.getElementById("qaMoreClose").onclick=mClose;
  mb.addEventListener("click",e=>{if(e.target===mb)mClose()});
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!mb.hidden)mClose()});
  const backdrop=document.getElementById("qaFeedbackBackdrop");
  const open=()=>{backdrop.hidden=false;document.getElementById("qaFeedbackMessage").focus()};
  const close=()=>{backdrop.hidden=true};
  document.getElementById("qaFeedbackFab").onclick=open;
  document.getElementById("qaFeedbackClose").onclick=close;
  document.getElementById("qaFeedbackCancel").onclick=close;
  backdrop.addEventListener("click",e=>{if(e.target===backdrop)close()});
  document.getElementById("qaFeedbackSend").onclick=sendFeedback;
  document.getElementById("qaErrorClose").onclick=()=>document.getElementById("qaErrorDrawer").hidden=true;
  document.getElementById("qaErrorRetry").onclick=()=>location.reload();
  document.getElementById("qaErrorReport").onclick=()=>{
    open();
    const msg=document.getElementById("qaFeedbackMessage");
    const meta=document.getElementById("qaErrorMeta").textContent;
    msg.value="Błąd aplikacji\n"+meta+"\n\nCo robiłem: ";
  };
}

async function sendFeedback(){
  const status=document.getElementById("qaFeedbackStatus");
  const btn=document.getElementById("qaFeedbackSend");
  const category=document.getElementById("qaFeedbackCategory").value;
  const subject=document.getElementById("qaFeedbackSubject").value.trim()||"Feedback z aplikacji";
  const message=document.getElementById("qaFeedbackMessage").value.trim();
  if(message.length<5){status.textContent="Opisz problem lub pomysł trochę dokładniej.";return}
  btn.disabled=true;status.textContent="Wysyłam…";
  try{
    if(!window.QualityAuth||!(await window.QualityAuth.isAuthenticated())){
      status.innerHTML='Aby zapisać feedback na koncie, <a href="/login?next='+encodeURIComponent(location.pathname+location.search)+'">zaloguj się</a>.';
      return;
    }
    const headers=await window.QualityAuth.headers({"content-type":"application/json"});
    const r=await fetch("/api/quality-support",{method:"POST",headers,body:JSON.stringify({
      category,subject,
      message:message+"\n\n[auto] ekran: "+location.pathname+" · plan: "+currentPlan+" · build: "+(document.body?.dataset?.build||"n/a")
    })});
    const d=await r.json().catch(()=>({}));
    if(!r.ok||!d.ok)throw new Error(d.error||("HTTP "+r.status));
    status.textContent="Zapisane. Dziękujemy — zgłoszenie trafiło do kolejki.";
    document.getElementById("qaFeedbackMessage").value="";
    document.getElementById("qaFeedbackSubject").value="";
  }catch(e){status.textContent="Nie udało się wysłać: "+String(e?.message||e)}
  finally{btn.disabled=false}
}

function showDiagnostic({title="Coś poszło nie tak",message="Operacja nie została wykonana.",meta=""}={}){
  injectShell();
  const d=document.getElementById("qaErrorDrawer");
  document.getElementById("qaErrorTitle").textContent=title;
  document.getElementById("qaErrorCopy").textContent=message;
  document.getElementById("qaErrorMeta").textContent=meta;
  d.hidden=false;
}

function upgradeModal(required,feature,buy){
  injectShell();
  const backdrop=document.getElementById("qaFeedbackBackdrop");
  const modal=backdrop.querySelector(".qa-modal");
  const original=modal.innerHTML;
  modal.innerHTML=`
    <button class="qa-modal-close" id="qaUpgradeClose" type="button">×</button>
    <div class="qa-kicker">ODKRYJ WIĘCEJ</div>
    <h3>${esc(feature||"Ta funkcja")} jest w pakiecie ${esc(required.toUpperCase())}</h3>
    <p class="qa-upgrade-copy">Widzisz ten moduł celowo — możesz sprawdzić, co zyskasz po przejściu na wyższy plan.</p>
    <div class="qa-upgrade-sheen"><span>✦</span><b>${esc(required.toUpperCase())}</b><span>✦</span></div>
    ${buy&&buy.href?`<a class="qa-btn qa-upgrade-btn" href="${esc(buy.href)}">${esc(buy.label||"Kup osobno")}</a><a class="qa-btn ghost qa-upgrade-btn" style="margin-top:8px" href="/quality/cennik/#plans">Zobacz pakiety</a>`:`<a class="qa-btn qa-upgrade-btn" href="/quality/cennik/#plans">Zobacz pakiety</a>`}
  `;
  backdrop.hidden=false;
  const restore=()=>{backdrop.hidden=true;modal.innerHTML=original;injectModalBindings()};
  document.getElementById("qaUpgradeClose").onclick=restore;
  backdrop.onclick=e=>{if(e.target===backdrop)restore()};
}

function injectModalBindings(){
  const fab=document.getElementById("qaFeedbackFab"),backdrop=document.getElementById("qaFeedbackBackdrop");
  if(!fab||!backdrop)return;
  fab.onclick=()=>backdrop.hidden=false;
  const close=()=>backdrop.hidden=true;
  document.getElementById("qaFeedbackClose")?.addEventListener("click",close);
  document.getElementById("qaFeedbackCancel")?.addEventListener("click",close);
  document.getElementById("qaFeedbackSend")?.addEventListener("click",sendFeedback);
}

function applyPlan(plan,data){
  currentPlan=String(plan||"free").toLowerCase();
  dashboard=data||dashboard;
  document.body.dataset.plan=currentPlan;
  document.documentElement.dataset.plan=currentPlan;
  document.querySelectorAll("[data-required-plan]").forEach(el=>{
    const needed=String(el.dataset.requiredPlan||"basic").toLowerCase();
    const locked=el.dataset.purchased!=="1"&&rank(currentPlan)<rank(needed);
    el.classList.toggle("qa-locked",locked);
    let badge=el.querySelector(":scope > .qa-lock-badge");
    if(locked&&!badge){
      badge=document.createElement("div");
      badge.className="qa-lock-badge";
      badge.textContent="✦ "+needed.toUpperCase();
      el.prepend(badge);
    }
    if(!locked&&badge)badge.remove();
    if(locked&&!el.dataset.qaLockBound){
      el.dataset.qaLockBound="1";
      el.addEventListener("click",e=>{
        if(!el.classList.contains("qa-locked"))return;
        const interactive=e.target.closest("a,button");
        if(interactive){
          e.preventDefault();
          e.stopPropagation();
        }
        upgradeModal(needed,el.dataset.feature||el.querySelector("b,h3,h4")?.textContent||"Moduł",el.dataset.buyHref?{href:el.dataset.buyHref,label:el.dataset.buyLabel}:null);
      });
    }
  });
  document.querySelectorAll("[data-current-plan]").forEach(el=>el.textContent=currentPlan.toUpperCase());
  const dockPlan=document.getElementById("qaDockPlan");if(dockPlan)dockPlan.textContent=currentPlan.toUpperCase();
  const path=location.pathname;
  document.querySelectorAll(".qa-dock a").forEach(a=>a.classList.remove("active"));
  const g=groupOf(path);
  const target=g||(/\/quality\/(training|game|assistant|account|emergency|support)/.test(path)?"more":"hub");
  document.querySelector('.qa-dock [data-dock="'+target+'"]')?.classList.add("active");
  window.dispatchEvent(new CustomEvent("qa:plan",{detail:{plan:currentPlan,rank:rank(currentPlan),dashboard}}));
}

async function resolvePlan(){
  let plan="free",data=null;
  try{
    if(window.QualityAuth&&await window.QualityAuth.isAuthenticated()){
      const headers=await window.QualityAuth.headers({"content-type":"application/json"});
      const r=await fetch("/api/quality-account?mode=dashboard",{method:"POST",headers,body:"{}"});
      data=await r.json().catch(()=>null);
      if(r.ok&&data?.ok)plan=data.membership?.plan?.slug||"free";
    }
  }catch(e){}
  planResolved=true;
  applyPlan(plan,data);
  return {plan,data};
}

const nativeFetch=window.fetch.bind(window);
window.fetch=async(...args)=>{
  try{
    const r=await nativeFetch(...args);
    const url=typeof args[0]==="string"?args[0]:(args[0]?.url||"request");
    if(r.status>=500){
      showDiagnostic({title:"Serwer zgłosił błąd",message:"Ta operacja nie została wykonana. Możesz spróbować ponownie albo wysłać zgłoszenie.",meta:"HTTP "+r.status+" · "+url});
    }
    return r;
  }catch(e){
    showDiagnostic({title:"Brak połączenia",message:"Nie udało się połączyć z usługą. Sprawdź połączenie lub spróbuj ponownie.",meta:String(e?.message||e)});
    throw e;
  }
};

window.addEventListener("error",e=>{
  if(!e?.message)return;
  showDiagnostic({title:"Błąd interfejsu",message:"Aplikacja wykryła błąd na tym ekranie.",meta:e.message+" · "+(e.filename||location.pathname)+":"+String(e.lineno||"")});
});
window.addEventListener("unhandledrejection",e=>{
  showDiagnostic({title:"Operacja nie została zakończona",message:"Wystąpił nieobsłużony problem podczas wykonywania zadania.",meta:String(e.reason?.message||e.reason||"unknown")});
});

const ready=new Promise(resolve=>{
  const run=async()=>{injectShell();resolve(await resolvePlan())};
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",run,{once:true});else run();
});

window.QAExperience={
  ready,
  currentPlan:()=>currentPlan,
  planRank:()=>rank(currentPlan),
  dashboard:()=>dashboard,
  refreshPlan:resolvePlan,
  reportIssue:showDiagnostic,
  applyPlan,
  reapply:()=>applyPlan(currentPlan,dashboard),
  embedded:()=>{try{return window.self!==window.top}catch(_){return true}}
};
})();