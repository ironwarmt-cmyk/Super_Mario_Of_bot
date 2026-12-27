import { getVercelOidcToken } from "@vercel/oidc";
import { resolveQualityIdentity } from "../lib/quality-auth.js";
import {
  getUserProfile,
  getQualityAssistantStatus,
  startQualityAssistantSession,
  heartbeatQualityAssistantSession,
  stopQualityAssistantSession,
  listQualityAssistantMessages,
  countQualityAssistantUserMessagesSince,
  saveQualityAssistantMessage,
  createQualityEmergencyEvidenceUrl,
  reserveQualityEmergencyAi,
  settleQualityEmergencyAi
} from "../lib/db.js";
import {
  QUALITY_AGENT_SPECIALISTS,
  buildQualityAgentInstructions,
  agentDisplayName
} from "../lib/quality-agents.js";
import { loadQualityKnowledge } from "../lib/quality-knowledge.js";
import crypto from "node:crypto";
import { jsonIn, reqLang } from "../lib/jezyk.js";
import { enqueueDocument, answerOrQueue, jobsFor, jobFile, processJobs, enqueueLabel, labelJob, labelQuota } from "../lib/quality-jobs.js";
import { aiText } from "../lib/ai-call.js";
import { BIELIK_RULES, ruleFindings, cleanCtx as cleanLabelCtx } from "../lib/label-law.js";
import { SOURCES_RULE, WEB_SEARCH_TOOL, keepTrusted, isTrustedUrl } from "../lib/trusted-sources.js";

// Zdjęcie etykiety w Quality Copilocie: ocena przez model z obsługą obrazów. Autor: MT
const LABEL_GUIDE = `\n\nUŻYTKOWNIK PRZESŁAŁ ZDJĘCIE (najczęściej etykiety produktu spożywczego). Oceniasz etykietę z perspektywy PRODUCENTA (podmiotu odpowiedzialnego z art. 8 rozp. 1169/2011), według procedury Jem Bezpiecznie: 10 kroków instrukcji roboczej i karty kontrolnej 15 kryteriów. Opisuj tylko to, co widać; czego nie widać lub nie da się zmierzyć ze zdjęcia (wysokość litery „x”, wysokość cyfr ilości nominalnej, pole widzenia, pogrubienie), oznacz jako „WER – do weryfikacji na proofie 1:1”.
Odpowiedź ZAWSZE w tym układzie (zwykły tekst, nagłówki wielkimi literami, bez Markdown):
1. WERDYKT: „NIEZGODNA — WYMAGANA KOREKTA” (gdy choć jeden punkt krytyczny karty ma wynik NIE – zasada STOP GATE: nie drukować, nie zwalniać partii), „WARUNKOWO ZGODNA — KOREKTA PRZED DRUKIEM” albo „ZGODNA W ZAKRESIE OCENIANYM — WYMAGANA WERYFIKACJA”, plus 2–3 zdania o głównych ryzykach i organach (IJHARS, PIS, IW).
2. DANE Z ETYKIETY: nazwa, masa netto, partia, daty, kraj pochodzenia, owal weterynaryjny, podmiot.
3. KARTA KONTROLNA (15 punktów, każdy: numer, wynik TAK/NIE/WER/ND, jedno zdanie): 1 kwalifikacja kategorii i przepisów sektorowych; 2 dane obowiązkowe art. 9 i zał. III, język, pole widzenia; 3 nazwa (bez kodów, stan fizyczny zał. VI, nazwy chronione); 4 składniki, kolejność, składniki złożone, QUID; 5 dodatki z kategorią funkcjonalną, aromaty, enzymy, GMO; 6 alergeny wyróżnione i „może zawierać” z nazwami ustawowymi; 7 wartość odżywcza (tabela, 7 pozycji liczbami, zaokrąglenia KE, energia wg zał. XIV z błonnikiem); 8 formuła daty, „Zamrożono dnia”, partia; 9 przechowywanie i limity (np. +4 °C surowe wyroby mięsne, +2 °C mięso mielone), instrukcja użycia; 10 pochodzenie (2018/775); 11 znaki szczególne (owal – „WE” dopuszczalne do 31.12.2028); 12 oświadczenia i przekaz (art. 7, 1924/2006); 13 litera „x” ≥ 1,2 mm; 14 cyfry ilości nominalnej 2/3/4/6 mm; 15 redakcja (spacje przed jednostkami SI, fleksja, interpunkcja).
4. NIEZGODNOŚCI KRYTYCZNE, 5. UCHYBIENIA ŚREDNIE, 6. DO WERYFIKACJI, 7. ELEMENTY ZGODNE – każda pozycja: cytat z etykiety w cudzysłowie, co jest nie tak, podstawa prawna (akt i artykuł).
8. PLAN CAPA: priorytet (I natychmiast / II przed drukiem / III redakcja), działanie, dowód zamknięcia (np. sprawozdanie z badań, walidacja, proof 1:1).
Na końcu jedno zdanie: pełny raport z wykresami, kartą kontrolną i PDF „Przeanalizowane przez Jem Bezpiecznie” jest w zakładce Prawo → Analiza etykiety. Przepisy podawaj tylko te, których jesteś pewien. Odpowiadaj po polsku, chyba że użytkownik pisze w innym języku.`;

// Konta bez limitu Copilota i dokumentów (właściciel): web i Telegram + opcjonalnie env QUALITY_UNLIMITED_USERS
const UNLIMITED = new Set([-1064448415444849, 6690069692, ...String(process.env.QUALITY_UNLIMITED_USERS || "").split(",").map(Number).filter(Boolean)]);
const markUnlimited = (id, status) => (status && UNLIMITED.has(Number(id)) ? { ...status, unlimited: true } : status);

function json(res, status, data) {
  return res.status(status).json(data);
}

function specialistKey(value) {
  const key = String(value || "").toLowerCase();
  return QUALITY_AGENT_SPECIALISTS[key] ? key : "other";
}

function extractResponseText(payload) {
  const texts = [];
  for (const item of payload?.output || []) {
    if (item?.type !== "message") continue;
    for (const part of item?.content || []) {
      if (part?.type === "output_text" && part?.text) {
        texts.push(part.text);
      }
    }
  }
  return texts.join("\n\n").trim();
}

function extractSources(payload) {
  const seen = new Set();
  const sources = [];
  for (const item of payload?.output || []) {
    for (const part of item?.content || []) {
      for (const annotation of part?.annotations || []) {
        const citation =
          annotation?.type === "url_citation"
            ? annotation
            : annotation?.url_citation;
        const url = citation?.url;
        if (!url || seen.has(url)) continue;
        seen.add(url);
        sources.push({
          title: citation?.title || url,
          url
        });
        if (sources.length >= 8) return sources;
      }
    }
  }
  return sources;
}

function historyAsInput(history, userMessage) {
  const items = [];
  for (const msg of history.slice(-16)) {
    items.push({
      role: msg.role === "assistant" ? "assistant" : "user",
      content: msg.content
    });
  }
  items.push({ role: "user", content: userMessage });
  return items;
}

function cleanEmergencyJson(text) {
  const raw=String(text||"").trim();
  const fenced=/^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(raw);
  return fenced?fenced[1].trim():raw;
}

function emergencyInstructions({ standard, version, auditDate, context }) {
  return `You are the Emergency Audit Support analyst for a food-industry Quality Assurance application.
Audit timing is urgent.
Standard: ${standard}
Applicable version / transition note: ${version}
Audit date: ${auditDate||"not specified"}
Site context: ${context||"none"}

Rules:
- This is pre-audit readiness support, not certification and not a guarantee of outcome.
- Analyze ONLY the supplied evidence plus current official requirements found through web search.
- Separate "document exists" from "implemented and evidenced".
- Identify contradictions, obsolete records, missing verification, weak effectiveness checks and likely auditor follow-up.
- Prioritize CRITICAL/HIGH issues that could materially threaten audit outcome.
- Do not invent clause numbers. If uncertain, describe the requirement without a clause number.
- Prefer official standard-owner sources for current requirements.
- Actions must be realistic before the stated audit date.
Return VALID JSON ONLY:
{
 "summary":"...",
 "risk_level":"RED|AMBER|GREEN",
 "readiness_delta":0,
 "findings":[{"severity":"CRITICAL|HIGH|MEDIUM|LOW","area":"...","issue":"...","evidence":"...","action":"...","owner_hint":"...","deadline_hint":"D-1"}],
 "missing_evidence":["..."],
 "auditor_questions":["..."],
 "next_steps":["..."]
}
readiness_delta must be between -30 and 10.`;
}

async function aiTransport(requestedModel=null) {
  const openaiKey=String(process.env.OPENAI_API_KEY||"").trim();
  if(openaiKey){
    const directModel=String(requestedModel||process.env.OPENAI_QUALITY_MODEL||"gpt-5.6-luna").replace(/^openai\//,"");
    return {
      provider:"openai",
      url:"https://api.openai.com/v1/responses",
      token:openaiKey,
      model:directModel
    };
  }

  const explicitGatewayToken=String(process.env.AI_GATEWAY_API_KEY||process.env.VERCEL_OIDC_TOKEN||"").trim();
  if(explicitGatewayToken){
    return {
      provider:"vercel-ai-gateway",
      url:"https://ai-gateway.vercel.sh/v1/responses",
      token:explicitGatewayToken,
      model:String(requestedModel||process.env.OPENAI_QUALITY_MODEL_GATEWAY||"openai/gpt-5.6-luna")
    };
  }

  try {
    const oidcToken=String(await getVercelOidcToken()||"").trim();
    if(oidcToken){
      return {
        provider:"vercel-ai-gateway-oidc",
        url:"https://ai-gateway.vercel.sh/v1/responses",
        token:oidcToken,
        model:String(requestedModel||process.env.OPENAI_QUALITY_MODEL_GATEWAY||"openai/gpt-5.6-luna")
      };
    }
  } catch (error) {
    console.error("quality_ai_oidc_unavailable",error instanceof Error?error.message:error);
  }

  throw new Error("QUALITY_AI_UNAVAILABLE");
}

async function postAIResponse(body,{allowWebSearch=true,model=null}={}) {
  const transport=await aiTransport(model);
  const requestBody={...body,model:transport.model};
  if(allowWebSearch){
    requestBody.tools=[{type:"web_search"}];
    requestBody.tool_choice="auto";
  }

  async function send(payload){
    const response=await fetch(transport.url,{
      method:"POST",
      headers:{
        Authorization:`Bearer ${transport.token}`,
        "Content-Type":"application/json"
      },
      body:JSON.stringify(payload),
      signal:AbortSignal.timeout(55000)
    });
    const data=await response.json().catch(()=>({}));
    return {response,data};
  }

  let attempt=await send(requestBody);
  if(
    !attempt.response.ok &&
    allowWebSearch &&
    transport.provider.startsWith("vercel-ai-gateway") &&
    [400,404,422].includes(attempt.response.status)
  ){
    const withoutTools={...requestBody};
    delete withoutTools.tools;
    delete withoutTools.tool_choice;
    attempt=await send(withoutTools);
  }

  if(!attempt.response.ok){
    throw new Error(
      attempt.data?.error?.message ||
      attempt.data?.message ||
      `AI request failed with HTTP ${attempt.response.status}`
    );
  }

  return {
    payload:attempt.data,
    provider:transport.provider,
    model:attempt.data?.model||transport.model
  };
}

function emergencyModel(profile="evidence"){
  return ["red_team","auditor"].includes(String(profile||"").toLowerCase())
    ? "openai/gpt-5.6-sol"
    : "openai/gpt-5.6-luna";
}

function estimateEmergencyProviderCostGrosz(model,inputTokens,outputTokens){
  const key=String(model||"").toLowerCase();
  let inputPerM=5,outputPerM=25;
  if(key.includes("gpt-5.6-luna")){inputPerM=0.20;outputPerM=1.20;}
  else if(key.includes("gpt-5.6-sol")){inputPerM=4;outputPerM=20;}
  else if(key.includes("gpt-6-luna")){inputPerM=0.10;outputPerM=0.50;}
  else if(key.includes("gpt-6-sol")){inputPerM=2;outputPerM=10;}

  const tokenUsd=(Math.max(0,inputTokens)/1_000_000)*inputPerM+
    (Math.max(0,outputTokens)/1_000_000)*outputPerM;
  const webSearchUsd=0.01;
  const usdPln=Math.max(3,Number(process.env.QUALITY_AI_USD_PLN_RATE||4.25));
  const safetyFactor=1.15;
  return Math.max(5,Math.ceil((tokenUsd+webSearchUsd)*usdPln*100*safetyFactor));
}

function mimeFromName(name=""){
  const lower=String(name).toLowerCase();
  if(lower.endsWith(".pdf"))return "application/pdf";
  if(lower.endsWith(".docx"))return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  if(lower.endsWith(".xlsx"))return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  if(lower.endsWith(".csv"))return "text/csv";
  if(lower.endsWith(".txt"))return "text/plain";
  if(lower.endsWith(".png"))return "image/png";
  if(lower.endsWith(".webp"))return "image/webp";
  if(lower.endsWith(".jpg")||lower.endsWith(".jpeg"))return "image/jpeg";
  return "application/octet-stream";
}

async function privateEvidenceInput(fileUrl,fileName){
  const response=await fetch(fileUrl,{signal:AbortSignal.timeout(20000)});
  if(!response.ok)throw new Error("Nie udało się odczytać prywatnego pliku do analizy.");
  const bytes=Buffer.from(await response.arrayBuffer());
  if(bytes.length>12*1024*1024){
    throw new Error("Plik jest zbyt duży do analizy AI. Maksymalnie 12 MB.");
  }
  const mime=String(response.headers.get("content-type")||"").split(";")[0]||mimeFromName(fileName);
  const dataUrl=`data:${mime};base64,${bytes.toString("base64")}`;
  return {mime,dataUrl};
}

async function callEmergencyAI({ standard, version, auditDate, context, imageData, fileUrl, fileName, profile, lang = "pl" }) {
  const content=[{type:"input_text",text:emergencyInstructions({standard,version,auditDate,context})+jsonIn(lang)}];

  if(imageData){
    if(!/^data:image\/(png|jpeg|jpg|webp);base64,/i.test(imageData))throw new Error("Nieprawidłowy obraz ekranu.");
    if(imageData.length>7_000_000)throw new Error("Zrzut ekranu jest zbyt duży do analizy.");
    content.push({type:"input_image",image_url:imageData,detail:"high"});
  }

  if(fileUrl){
    const evidence=await privateEvidenceInput(fileUrl,fileName);
    if(evidence.mime.startsWith("image/")){
      content.push({type:"input_image",image_url:evidence.dataUrl,detail:"high"});
    }else{
      content.push({
        type:"input_file",
        filename:String(fileName||"evidence").slice(0,180),
        file_data:evidence.dataUrl
      });
    }
  }

  const requestedModel=emergencyModel(profile);
  const ai=await postAIResponse({
    input:[{role:"user",content}],
    max_output_tokens:2600,
    store:false
  },{allowWebSearch:true,model:requestedModel});

  const raw=extractResponseText(ai.payload);
  if(!raw)throw new Error("AI nie zwróciło wyniku analizy.");
  let result;
  try{
    result=JSON.parse(cleanEmergencyJson(raw));
  }catch{
    result={summary:raw,risk_level:"AMBER",readiness_delta:0,findings:[],missing_evidence:[],auditor_questions:[],next_steps:[]};
  }

  return {
    ...result,
    readiness_delta:Math.max(-30,Math.min(10,Number(result?.readiness_delta||0))),
    model:ai.model,
    provider:ai.provider,
    analyzed_at:new Date().toISOString(),
    sources:extractSources(ai.payload),
    _usage:{
      input_tokens:Number(ai.payload?.usage?.input_tokens||0),
      output_tokens:Number(ai.payload?.usage?.output_tokens||0),
      estimated_provider_cost_grosz:estimateEmergencyProviderCostGrosz(
        ai.model,
        Number(ai.payload?.usage?.input_tokens||0),
        Number(ai.payload?.usage?.output_tokens||0)
      )
    }
  };
}

const QUALITY_AUDIT_SPECIALISTS=new Set(["audit","auditor","red_team"]);
const QUALITY_AUDIT_MODES=new Set(["audit","auditor","red_team"]);

function qualityModelFor(specialist,mode){
  const audit=QUALITY_AUDIT_SPECIALISTS.has(String(specialist||"").toLowerCase())||QUALITY_AUDIT_MODES.has(String(mode||"").toLowerCase());
  if(!audit)return null;
  return String(process.env.OPENAI_QUALITY_AUDIT_MODEL||"openai/gpt-5.6-sol");
}

function qualityMonthlyMessageLimit(){
  const raw=Number(process.env.QUALITY_COPILOT_MONTHLY_MESSAGES);
  return Number.isFinite(raw)&&raw>0?Math.floor(raw):600;
}

function currentPeriodStartIso(){
  const now=new Date();
  return new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),1)).toISOString();
}

async function callQualityAI({ specialist, locale, history, message, mode = "" }) {
  const internalKnowledge = await loadQualityKnowledge(specialist);
  const instructions =
    buildQualityAgentInstructions(specialist, locale) + SOURCES_RULE +
    "\n\nINTERNAL IMPLEMENTATION KNOWLEDGE\n" +
    "Use the following project material as internal implementation context. It is not proof that an external legal or certification requirement is current; verify current external requirements with official sources when live search is available.\n\n" +
    internalKnowledge;

  const ai=await postAIResponse({
    instructions,
    input:historyAsInput(history,message),
    max_output_tokens:2200,
    store:false
  },{allowWebSearch:true,model:qualityModelFor(specialist,mode)});

  const text=extractResponseText(ai.payload);
  if(!text)throw new Error("AI nie zwróciło odpowiedzi.");

  return {
    text:keepTrusted(text),
    sources:(extractSources(ai.payload)||[]).filter((x)=>isTrustedUrl(typeof x==="string"?x:x?.url||"")),
    model:ai.model,
    provider:ai.provider
  };
}

/** Skrót wyników reguł dla Bielika na telefonie: co potwierdzono na etykiecie i co już zgłoszono (bez powtórzeń). */
function labelPrechecks(input) {
  try {
    const r = ruleFindings({ text: String(input.label_text || "").slice(0, 8000), product: input.product, process: input.process, ctx: cleanLabelCtx(input.ctx || {}) });
    return { confirmed: r.filter((f) => f.st === "ok" && f.frag).map((f) => ({ law: f.law, frag: String(f.frag).slice(0, 80) })).slice(0, 40), found: r.filter((f) => f.st !== "ok").map((f) => ({ law: f.law, st: f.st, frag: String(f.frag || "").slice(0, 80), msg: String(f.msg).slice(0, 240) })).slice(0, 40) };
  } catch { return null; }
}

async function sendToBielikLabelJob({ image, email, note, ...extra }) {
  try {
    const r = await fetch(`${process.env.BIELIK_URL || "https://czat.jembezpiecznie.com"}/label-job`, {
      method: "POST", headers: { "content-type": "application/json", origin: "https://jembezpiecznie.com" },
      body: JSON.stringify({ image, email, note, ...extra }), signal: AbortSignal.timeout(20000),
    });
    const b = await r.json().catch(() => ({}));
    if (r.ok && b?.ok) return { ok: true, id: b.id || null, message: b.message || "Etykieta jest w trakcie analizy Bielika. Wynik przyjdzie na Twój adres e-mail." };
    return { ok: false, message: b?.error ? `Bielik nie przyjął zdjęcia: ${b.error}` : "Bielik jest teraz niedostępny – analiza e-mail nie została wysłana. Raport w module powstanie normalnie." };
  } catch { return { ok: false, message: "Bielik jest teraz niedostępny – analiza e-mail nie została wysłana. Raport w module powstanie normalnie." }; }
}

export default async function handler(req, res) {
  if (req.method === "GET") {
    return json(res, 200, {
      ok: true,
      service: "Quality specialist assistant",
      aiConfigured: Boolean(process.env.OPENAI_API_KEY || process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_OIDC_TOKEN || process.env.VERCEL),
      aiProvider: process.env.OPENAI_API_KEY ? "openai" : (process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_OIDC_TOKEN ? "vercel-ai-gateway" : (process.env.VERCEL ? "vercel-ai-gateway-oidc" : "unavailable"))
    });
  }

  if (req.method !== "POST") {
    return json(res, 405, { ok: false, error: "Method not allowed" });
  }

  // Worker kolejki VIP (Supabase cron co minutę, nagłówek x-bot-secret jak w /api/maintenance).
  // Przegląd tygodniowy analizy etykiet (Supabase cron w poniedziałek): lekcje do zatwierdzenia + zmiany w prawie.
  // Tłumacz kreatora etykiet – wywołanie serwerowe (testy, nagrania): ten sam kod co dla użytkownika.
  if (req.body?.action === "label_translate_server") {
    const token = process.env.TELEGRAM_BOT_TOKEN || "";
    const expected = token ? crypto.createHash("sha256").update(token).digest("hex") : "";
    if (!expected || req.headers["x-bot-secret"] !== expected) return json(res, 401, { ok: false, error: "Unauthorized" });
    const { translateCard } = await import("../lib/label-translate.js");
    return json(res, 200, await translateCard(req.body?.card || {}, req.body?.langs || []));
  }
  if (req.body?.action === "label_format_detect_server") {
    const token = process.env.TELEGRAM_BOT_TOKEN || "";
    const expected = token ? crypto.createHash("sha256").update(token).digest("hex") : "";
    if (!expected || req.headers["x-bot-secret"] !== expected) return json(res, 401, { ok: false, error: "Unauthorized" });
    const { detectLayout } = await import("../lib/label-format.js");
    return json(res, 200, await detectLayout({ image: req.body?.image, multi: !!req.body?.multi, langs: req.body?.langs || ["pl"] }));
  }
  if (req.body?.action === "label_learning_digest") {
    const token = process.env.TELEGRAM_BOT_TOKEN || "";
    const expected = token ? crypto.createHash("sha256").update(token).digest("hex") : "";
    if (!expected || req.headers["x-bot-secret"] !== expected) return json(res, 401, { ok: false, error: "Unauthorized" });
    const { weeklyDigest } = await import("../lib/label-watch.js");
    const out = await weeklyDigest({ adminIds: [...UNLIMITED], adminEmail: process.env.QUALITY_ADMIN_EMAIL || "", publicUrl: process.env.QUALITY_PUBLIC_URL || "https://qasupport.jembezpiecznie.com" }).catch((e) => ({ error: e instanceof Error ? e.message : String(e) }));
    return json(res, 200, { ok: true, ...out });
  }
  if (req.body?.action === "process_jobs") {
    const token = process.env.TELEGRAM_BOT_TOKEN || "";
    const expected = token ? crypto.createHash("sha256").update(token).digest("hex") : "";
    if (!expected || req.headers["x-bot-secret"] !== expected) return json(res, 401, { ok: false, error: "Unauthorized" });
    const done = await processJobs({ cloudAnswer: callQualityAI }).catch((e) => [{ error: e instanceof Error ? e.message : String(e) }]);
    return json(res, 200, { ok: true, done });
  }

  const identity = await resolveQualityIdentity(req);
  if (!identity?.telegramUserId) {
    return json(res, 401, {
      ok: false,
      error: "Sign in to Quality Assurance Support to use the assistant."
    });
  }
  const user = identity.user || { id: identity.telegramUserId };

  const action = String(req.body?.action || "status");
  const specialist = specialistKey(req.body?.specialist);

  try {
    if (action === "emergency_analyze") {
      const standard=String(req.body?.standard||"").slice(0,160);
      const version=String(req.body?.version||"").slice(0,200);
      const auditDate=String(req.body?.audit_date||"").slice(0,20);
      const context=String(req.body?.context||"").slice(0,5000);
      const mode=String(req.body?.mode||"");
      const profile=String(req.body?.profile||"evidence").slice(0,40);
      let imageData=null,fileUrl=null,fileName=null,reservation=null;

      if(!["document","screen","text"].includes(mode)){
        return json(res,400,{ok:false,error:"Invalid Emergency analysis mode"});
      }

      try{
        reservation=await reserveQualityEmergencyAi(user.id,mode);

        if(mode==="document"){
          const path=String(req.body?.path||"");
          fileName=String(req.body?.file_name||"evidence").slice(0,180);
          const signed=await createQualityEmergencyEvidenceUrl(user.id,path);
          fileUrl=signed?.signed_url||null;
          if(!fileUrl)throw new Error("Could not create a private evidence URL");
        } else if(mode==="screen"){
          imageData=String(req.body?.image_data||"");
        }

        const analysis=await callEmergencyAI({
          standard,version,auditDate,context,imageData,fileUrl,fileName,profile,lang:reqLang(req)
        });

        const usage=analysis?._usage||{};
        const budget=await settleQualityEmergencyAi(reservation.usage_id,{
          model:analysis.model||"",
          input_tokens:Number(usage.input_tokens||0),
          output_tokens:Number(usage.output_tokens||0),
          estimated_provider_cost_grosz:Number(usage.estimated_provider_cost_grosz||0),
          success:true
        });
        delete analysis._usage;

        return json(res,200,{ok:true,analysis,ai_budget:budget});
      }catch(error){
        if(reservation?.usage_id){
          await settleQualityEmergencyAi(reservation.usage_id,{
            model:"",
            input_tokens:0,
            output_tokens:0,
            estimated_provider_cost_grosz:0,
            success:false
          }).catch(()=>{});
        }
        throw error;
      }
    }

    // Dokumenty dedykowane (VIP): przyjęcie do kolejki, lista „Moje dokumenty”, pobranie gotowego pliku.
    if (action === "company_document") {
      const out = await enqueueDocument({ telegramUserId: user.id, unlimited: UNLIMITED.has(Number(user.id)), input: { ...(req.body || {}), lang: reqLang(req) } });
      return json(res, out.status || 200, out.body);
    }
    // Weryfikacja etykiety (VIP): tekst z OCR na urządzeniu + opis procesu → kolejka Bielika.
    if (action === "label_check") {
      const { image, ...input } = req.body || {};
      const okImg = typeof image === "string" && /^data:image\/(jpeg|png|webp);base64,/.test(image) && image.length <= 6_000_000;
      // Raport PDF na e-mail: zawsze, gdy konto ma adres (chyba że użytkownik odznaczył); zdjęcie – jeśli przesłane.
      const wantMail = identity.email && input.mail_report !== false;
      const out = await enqueueLabel({ telegramUserId: user.id, unlimited: UNLIMITED.has(Number(user.id)), input: { ...input, lang: reqLang(req) }, mail: wantMail ? { email: identity.email, img: okImg && /^data:image\/(jpeg|png)/.test(image) ? image : null } : null });
      // Analiza prawna Bielika (telefon, /label-job): zdjęcie + e-mail konta, wynik przychodzi mailem. Zdjęcia nie zapisujemy.
      // Jeden raport, jeden e-mail: raport PDF z kolejki (karta 15 kryteriów). Osobna analiza mailowa z telefonu (/label-job)
      // ma inny układ i wysyła własne powiadomienia na Telegram – domyślnie wyłączona (LABEL_PHONE_MAILJOB=1 włącza).
      if (out.body?.ok) out.body.mail = wantMail ? { ok: true, message: `Raport PDF wyślemy na ${identity.email} po zakończeniu analizy.` } : identity.email ? null : { ok: false, message: "Konto logowane przez Telegram nie ma adresu e-mail – raport pobierzesz w PDF w module." };
      if (out.body?.ok && okImg && wantMail && process.env.LABEL_PHONE_MAILJOB === "1") {
        out.body.bielik_mail = identity.email
          ? await sendToBielikLabelJob({ image, email: identity.email, note: `QA Support · ${String(input.product || "").slice(0, 120)} · proces: ${String(input.process || "").slice(0, 600)}`, label_text: String(input.label_text || "").slice(0, 8000), product: String(input.product || "").slice(0, 200), process: String(input.process || "").slice(0, 2500), ctx: input.ctx || {}, source: "qa-support",
              // Zasady oceny i wyniki reguł dla analizy na telefonie (te same, co w kolejce): bez fałszywych „braków” i błędów OCR.
              guidelines: BIELIK_RULES, ocr: out.body.ocr || null, prechecks: labelPrechecks(input) })
          : { ok: false, message: "Wysyłka raportu na e-mail działa tylko przy logowaniu e-mailem (nie przez Telegram). Raport i PDF są w module." };
      }
      return json(res, out.status || 200, out.body);
    }
    // Kreator etykiety: tłumaczenie karty produktu (wpisanej po polsku) na wybrane języki etykiety.
    if (action === "label_translate") {
      if (!UNLIMITED.has(Number(user.id))) {
        const { labelQuota } = await import("../lib/quality-jobs.js");
        const q = await labelQuota(user.id).catch(() => ({ tier: 0 }));
        if (!q.tier) return json(res, 402, { ok: false, error: "Kreator etykiety jest dostępny od pakietu BASIC." });
      }
      const { translateCard } = await import("../lib/label-translate.js");
      const out = await translateCard(req.body?.card || {}, req.body?.langs || []);
      return json(res, out.ok ? 200 : 502, out);
    }
    // Kreator etykiety – „Mój format”: propozycja rozmieszczenia pól na wgranym wzorze firmy.
    if (action === "label_format_detect") {
      if (!UNLIMITED.has(Number(user.id))) {
        const { labelQuota } = await import("../lib/quality-jobs.js");
        const q = await labelQuota(user.id).catch(() => ({ tier: 0 }));
        if (!q.tier) return json(res, 402, { ok: false, error: "Kreator etykiety jest dostępny od pakietu BASIC." });
      }
      const { detectLayout } = await import("../lib/label-format.js");
      const out = await detectLayout({ image: req.body?.image, multi: !!req.body?.multi, langs: Array.isArray(req.body?.langs) ? req.body.langs.slice(0, 8).map(String) : ["pl"], nutrition: req.body?.nutrition !== false, widthMm: Number(req.body?.widthMm) || null, heightMm: Number(req.body?.heightMm) || null, digitsMm: Number(req.body?.digitsMm) || null });
      return json(res, out.ok ? 200 : 502, out);
    }
    if (action === "label_mail") {
      const out = await labelJob(user.id, String(req.body?.job_id || ""), reqLang(req));
      if (!out.body?.ok) return json(res, out.status || 404, out.body);
      const rep = out.body.job?.result?.report;
      if (!rep) return json(res, 409, { ok: false, error: "Raport nie jest jeszcze gotowy." });
      if (!identity.email) return json(res, 400, { ok: false, error: "Konto nie ma adresu e-mail (logowanie przez Telegram). Pobierz PDF przyciskiem w module." });
      const img = typeof req.body?.image === "string" && /^data:image\/(jpeg|png);base64,/.test(req.body.image) && req.body.image.length <= 6_000_000 ? req.body.image : null;
      try {
        const { mailReport } = await import("../lib/label-pdf.js");
        const sent = await mailReport({ email: identity.email, report: rep, photo: img, jobId: out.body.job.id, lang: reqLang(req) });
        return json(res, sent ? 200 : 503, sent ? { ok: true, email: identity.email } : { ok: false, error: "Wysyłka poczty jest chwilowo niedostępna." });
      } catch (e) { console.error("label_mail_failed", e?.message || e); return json(res, 500, { ok: false, error: "Nie udało się wysłać raportu." }); }
    }
    // Uczenie się: ocena ustalenia raportu („trafne” / „błędne” + komentarz). Treść ustalenia bierzemy z serwera, nie z przeglądarki.
    if (action === "label_feedback") {
      const out = await labelJob(user.id, String(req.body?.job_id || ""));
      if (!out.body?.ok) return json(res, out.status || 404, out.body);
      const n = Number(req.body?.n), verdict = req.body?.verdict === "true" ? "true" : req.body?.verdict === "false" ? "false" : "";
      const f = (out.body.job?.result?.findings || []).find((x) => Number(x.n) === n);
      if (!f || !verdict) return json(res, 400, { ok: false, error: "Nie znaleziono ustalenia." });
      const { signature } = await import("../lib/label-learning.js");
      const { saveLabelFeedback } = await import("../lib/db.js");
      try {
        await saveLabelFeedback(user.id, { job_id: out.body.job.id, finding_n: n, law: f.law, src: f.src, frag: f.frag, msg: f.msg, verdict, comment: String(req.body?.comment || "").slice(0, 500), product: out.body.job.product || "", signature: signature(f) || f.law });
        return json(res, 200, { ok: true });
      } catch (e) { return json(res, 500, { ok: false, error: "Nie udało się zapisać oceny." }); }
    }
    if (action === "label_feedback_list") {
      const { listLabelFeedback } = await import("../lib/db.js");
      const data = await listLabelFeedback(user.id, String(req.body?.job_id || "")).catch(() => []);
      return json(res, 200, { ok: true, feedback: data || [] });
    }
    // Nauka systemu – przegląd i zatwierdzanie lekcji (tylko administratorzy).
    if (action === "label_lessons" || action === "label_lesson_set") {
      if (!UNLIMITED.has(Number(user.id))) return json(res, 403, { ok: false, error: "Brak uprawnień." });
      const { listLabelLessons, setLabelLesson } = await import("../lib/db.js");
      if (action === "label_lesson_set") {
        const st = String(req.body?.status || "");
        const out = await setLabelLesson(String(req.body?.lesson_id || ""), st, String(req.body?.lesson_action || ""), String(req.body?.note || "")).catch((e) => ({ error: e.message }));
        return json(res, out?.error ? 500 : 200, out?.error ? { ok: false, error: out.error } : { ok: true, lesson: out });
      }
      const data = await listLabelLessons({ limit: 200, all: true }).catch(() => []);
      return json(res, 200, { ok: true, lessons: data || [] });
    }
    if (action === "label_job") {
      const out = await labelJob(user.id, String(req.body?.job_id || ""), reqLang(req));
      return json(res, out.status || 200, out.body);
    }
    if (action === "label_quota") {
      return json(res, 200, { ok: true, ...(await labelQuota(user.id)), unlimited: UNLIMITED.has(Number(user.id)), limits: { BASIC: 3, PRO: 10, VIP: 30 } });
    }
    if (action === "jobs") {
      const kind = ["document", "answer", "label"].includes(req.body?.kind) ? req.body.kind : undefined;
      return json(res, 200, { ok: true, ...(await jobsFor(user.id, kind)) });
    }
    if (action === "job_file") {
      const out = await jobFile(user.id, String(req.body?.job_id || ""));
      return json(res, out.status || 200, out.body);
    }

    if (action === "status") {
      const [profile, status0, history] = await Promise.all([
        getUserProfile(user.id),
        getQualityAssistantStatus(user.id),
        listQualityAssistantMessages(user.id, specialist)
      ]);

      return json(res, 200, {
        ok: true,
        profile,
        specialist,
        specialistName: agentDisplayName(
          specialist,
          reqLang(req, profile?.locale || "pl")
        ),
        status: markUnlimited(user.id, status0),
        history
      });
    }

    if (action === "start") {
      const status = await startQualityAssistantSession(
        user.id,
        specialist
      );
      return json(res, 200, { ok: true, specialist, status: markUnlimited(user.id, status) });
    }

    if (action === "heartbeat") {
      const status = await heartbeatQualityAssistantSession(user.id);
      return json(res, 200, { ok: true, specialist, status: markUnlimited(user.id, status) });
    }

    if (action === "stop") {
      const status = await stopQualityAssistantSession(user.id);
      return json(res, 200, { ok: true, specialist, status: markUnlimited(user.id, status) });
    }

    if (action === "message") {
      const image = typeof req.body?.image === "string" ? req.body.image : "";
      if (image && (!/^data:image\/(jpeg|png|webp|heic);base64,/.test(image) || image.length > 4_000_000)) {
        return json(res, 400, { ok: false, error: "Wyślij zdjęcie JPG lub PNG (do ok. 3 MB)." });
      }
      const message = String(req.body?.message || "").trim() || (image ? "Oceń tę etykietę." : "");
      if (!message) {
        return json(res, 400, { ok: false, error: "Message is required" });
      }

      const before = await heartbeatQualityAssistantSession(user.id);
      if (
        before?.session?.status !== "active" ||
        before?.session?.specialist !== specialist
      ) {
        return json(res, 409, {
          ok: false,
          error: "Start this specialist session first."
        });
      }

      if (Number(before?.remaining_seconds || 0) <= 0) {
        return json(res, 402, {
          ok: false,
          error: "Assistant allowance exhausted."
        });
      }

      const monthlyLimit = qualityMonthlyMessageLimit();
      const usedThisMonth = await countQualityAssistantUserMessagesSince(
        user.id,
        currentPeriodStartIso(),
        Object.keys(QUALITY_AGENT_SPECIALISTS)
      ).catch((error) => {
        console.error("quality_monthly_count_failed", error instanceof Error ? error.message : error);
        return 0;
      });
      if (usedThisMonth >= monthlyLimit) {
        return json(res, 429, {
          ok: false,
          code: "monthly_message_limit",
          limit: monthlyLimit,
          used: usedThisMonth,
          error: `Wykorzystano miesięczny limit ${monthlyLimit} wiadomości do Quality Copilota. Limit odnowi się 1. dnia kolejnego miesiąca.`
        });
      }

      const [profile, history] = await Promise.all([
        getUserProfile(user.id),
        listQualityAssistantMessages(user.id, specialist)
      ]);

      await saveQualityAssistantMessage(
        user.id,
        specialist,
        "user",
        image ? `📷 [zdjęcie etykiety] ${message}` : message
      );

      // Zdjęcie: odpowiada model z obsługą obrazów (Bielik na telefonie czyta tylko tekst).
      if (image) {
        try {
          const locale = reqLang(req, profile?.locale || "pl");
          const past = (history || []).slice(-6).map((m) => `${m.role === "assistant" ? "Copilot" : "Klient"}: ${String(m.content || "").slice(0, 1200)}`).join("\n");
          const out = await aiText({
            instructions: buildQualityAgentInstructions(specialist, locale) + LABEL_GUIDE + SOURCES_RULE,
            input: (past ? `Dotychczasowa rozmowa:\n${past}\n\n` : "") + `Pytanie klienta: ${message}`,
            images: [image], tools: WEB_SEARCH_TOOL, timeoutMs: 55000
          });
          out.text = keepTrusted(out.text);
          await saveQualityAssistantMessage(user.id, specialist, "assistant", out.text, { engine: "vision", model: out.model });
          const after = await heartbeatQualityAssistantSession(user.id);
          return json(res, 200, { ok: true, specialist, answer: out.text, engine: "vision", sources: [], status: markUnlimited(user.id, after) });
        } catch (e) {
          console.error("quality_label_vision_failed", e instanceof Error ? e.message : e);
          return json(res, 503, { ok: false, error: "Nie udało się teraz przeanalizować zdjęcia. Spróbuj ponownie za chwilę albo zrób wyraźniejsze zdjęcie etykiety." });
        }
      }

      // Copilot VIP: odpowiada Bielik na telefonie; gdy nie zdąży, odpowiedź idzie do kolejki i klient dostaje komunikat.
      // Bielik odpowiada po polsku, dlatego pytania po angielsku od razu obsługuje model w chmurze.
      if (process.env.QUALITY_COPILOT_ENGINE !== "cloud" && reqLang(req, profile?.locale || "pl") !== "en") {
        const r = await answerOrQueue({ telegramUserId: user.id, specialist, locale: reqLang(req, profile?.locale || "pl"), message, history });
        const after = await heartbeatQualityAssistantSession(user.id);
        if (r.queued) return json(res, 202, { ok: true, specialist, queued: true, job_id: r.job_id, notice: r.notice, eta_seconds: r.eta_seconds, status: markUnlimited(user.id, after) });
        return json(res, 200, { ok: true, specialist, answer: r.answer, engine: r.engine, sources: [], status: markUnlimited(user.id, after) });
      }

      const answer = await callQualityAI({
        specialist,
        locale: reqLang(req, profile?.locale || "pl"),
        history,
        message,
        mode: String(req.body?.mode || "")
      });

      await saveQualityAssistantMessage(
        user.id,
        specialist,
        "assistant",
        answer.text,
        {
          sources: answer.sources,
          model: answer.model,
          provider: answer.provider
        }
      );

      const after = await heartbeatQualityAssistantSession(user.id);

      return json(res, 200, {
        ok: true,
        specialist,
        answer: answer.text,
        sources: answer.sources,
        status: after
      });
    }

    return json(res, 400, { ok: false, error: "Unknown action" });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Assistant error";

    const status =
      /Emergency package required|Emergency AI budget exhausted/i.test(message)
        ? 402
        : /membership|required|included|allowance|exhausted/i.test(message)
          ? 403
        : /QUALITY_AI_UNAVAILABLE/i.test(message)
          ? 503
          : 500;

    const publicMessage=/Emergency package required/i.test(message)
      ? "Do analizy AI wymagany jest aktywny pakiet Emergency Support — 7 dni."
      : /Emergency AI budget exhausted/i.test(message)
        ? "Budżet AI w tym pakiecie został wykorzystany. Możesz dokupić kolejny 7-dniowy pakiet."
        : /QUALITY_AI_UNAVAILABLE/i.test(message)
          ? "Analiza AI nie jest jeszcze aktywna po stronie serwera."
          : /valid credit card|billing|free credits/i.test(message)
            ? "Analiza AI oczekuje na aktywację rozliczeń usługi AI po stronie administratora."
            : message;
    return json(res, status, { ok: false, error: publicMessage });
  }
}
