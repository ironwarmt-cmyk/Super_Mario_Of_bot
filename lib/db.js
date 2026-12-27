import crypto from "node:crypto";

const EDGE_URL =
  process.env.SUPABASE_EDGE_URL ||
  // Brama creator-platform-gw: obsługuje kolejkę VIP i limity dokumentów, resztę przekazuje do creator-platform-db.
  "https://ixivedtgqgryawxsxnqd.supabase.co/functions/v1/creator-platform-gw";

// quality-fx: płatności w euro i funtach oraz tłumaczenia angielskie (supabase/functions/quality-fx).
const FX_URL = "https://ixivedtgqgryawxsxnqd.supabase.co/functions/v1/quality-fx";
const FX_ACTIONS = new Set(["get_translations", "save_translations"]);

function getToken() {
  return process.env.TELEGRAM_BOT_TOKEN || "";
}

function botSecret(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function isDatabaseConfigured() {
  return Boolean(getToken() && EDGE_URL);
}

async function dbAction(action, payload = {}) {
  const token = getToken();

  if (!token) {
    throw new Error("TELEGRAM_BOT_TOKEN is not configured");
  }

  const cur = String(payload?.payment?.currency || "").toLowerCase();
  const fx = FX_ACTIONS.has(action) || (/^record_quality_(stripe_|emergency_purchase)/.test(action) && cur !== "" && cur !== "pln");

  const response = await fetch(fx ? FX_URL : EDGE_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-bot-secret": botSecret(token)
    },
    body: JSON.stringify({ action, ...payload })
  });

  const data = await response.json();

  if (!response.ok || !data?.ok) {
    throw new Error(data?.error || `Database bridge failed with HTTP ${response.status}`);
  }

  return data.data ?? null;
}

export async function bootstrapDatabase() {
  const token = getToken();

  if (!token) {
    throw new Error("TELEGRAM_BOT_TOKEN is not configured");
  }

  const response = await fetch(EDGE_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "bootstrap", telegram_token: token })
  });

  const data = await response.json();

  if (!response.ok || !data?.ok) {
    throw new Error(data?.error || `Database bootstrap failed with HTTP ${response.status}`);
  }

  return data;
}

export async function upsertTelegramUser(user) {
  if (!user?.id) return null;
  return dbAction("upsert_user", { user });
}

export async function getUserProfile(telegramUserId) {
  return dbAction("get_user_profile", { telegram_user_id: telegramUserId });
}

export async function setUserLocale(telegramUserId, locale) {
  return dbAction("set_user_locale", { telegram_user_id: telegramUserId, locale });
}

export async function listQualityPlans() {
  return (await dbAction("list_quality_plans")) || [];
}

export async function getQualityPlan(slug) {
  return dbAction("get_quality_plan", { slug });
}

export async function listQualityProducts(maxTierRank = 3) {
  return (await dbAction("list_quality_products", { max_tier_rank: maxTierRank })) || [];
}

export async function getQualityProduct(slug) {
  return dbAction("get_quality_product", { slug });
}

export async function getQualityProductAccess(telegramUserId, slug) {
  return dbAction("get_quality_product_access", {
    telegram_user_id: telegramUserId,
    slug
  });
}

export async function recordQualityProductPayment(user, payment) {
  return dbAction("record_quality_product_payment", { user, payment });
}

export async function listQualityServices() {
  return (await dbAction("list_quality_services")) || [];
}

export async function listQualityTokenPacks() {
  return (await dbAction("list_quality_token_packs")) || [];
}

export async function getQualityWallet(telegramUserId) {
  return dbAction("get_quality_wallet", { telegram_user_id: telegramUserId });
}

export async function getQualityTokenPack(tokens) {
  return dbAction("get_quality_token_pack", { tokens });
}

export async function recordQualityTokenPayment(user, payment) {
  return dbAction("record_quality_token_payment", { user, payment });
}

export async function recordQualityPlanPayment(user, payment) {
  return dbAction("record_quality_plan_payment", { user, payment });
}

export async function createQualityStripeCheckoutIntent(telegramUserId, token, purchaseKind, purchaseReference) {
  return dbAction("create_quality_stripe_checkout_intent", {
    telegram_user_id: telegramUserId,
    token,
    purchase_kind: purchaseKind,
    purchase_reference: purchaseReference
  });
}

export async function resolveQualityStripeCheckoutIntent(token, stripeCheckoutSessionId) {
  return dbAction("resolve_quality_stripe_checkout_intent", {
    token,
    stripe_checkout_session_id: stripeCheckoutSessionId
  });
}

export async function recordQualityStripePlanPayment(telegramUserId, payment) {
  return dbAction("record_quality_stripe_plan_payment", {
    telegram_user_id: telegramUserId,
    payment
  });
}

export async function recordQualityStripeProductPayment(telegramUserId, payment) {
  return dbAction("record_quality_stripe_product_payment", {
    telegram_user_id: telegramUserId,
    payment
  });
}

export async function syncQualityStripeSubscription(payload) {
  return dbAction("sync_quality_stripe_subscription", payload);
}

export async function markQualityPhysicalOrderPaid(payment) {
  return dbAction("mark_quality_physical_order_paid", { payment });
}

export async function getQualityLegalBundle(locale = "pl") {
  return dbAction("get_quality_legal_bundle", { locale });
}

export async function createQualityCheckoutConsent(user, purchaseKind, purchaseReference, consent, locale = "pl", source = "telegram_webapp") {
  return dbAction("create_quality_checkout_consent", {
    user,
    purchase_kind: purchaseKind,
    purchase_reference: purchaseReference,
    consent,
    locale,
    source
  });
}

export async function validateQualityCheckoutConsent(telegramUserId, consentToken, purchaseKind, purchaseReference) {
  return dbAction("validate_quality_checkout_consent", {
    telegram_user_id: telegramUserId,
    consent_token: consentToken,
    purchase_kind: purchaseKind,
    purchase_reference: purchaseReference
  });
}

export async function consumeQualityCheckoutConsent(telegramUserId, consentToken) {
  return dbAction("consume_quality_checkout_consent", {
    telegram_user_id: telegramUserId,
    consent_token: consentToken
  });
}

export async function setQualitySubscriptionAutoRenew(telegramUserId, autoRenew) {
  return dbAction("set_quality_subscription_auto_renew", {
    telegram_user_id: telegramUserId,
    auto_renew: autoRenew
  });
}

export async function recordQualityPlanRefund(user, refund) {
  return dbAction("record_quality_plan_refund", { user, refund });
}

export async function recordQualityShippingPayment(telegramUserId, payment) {
  return dbAction("record_quality_shipping_payment", {
    telegram_user_id: telegramUserId,
    payment
  });
}

export async function recordQualityShippingRefund(stripeCheckoutSessionId) {
  return dbAction("record_quality_shipping_refund", {
    stripe_checkout_session_id: stripeCheckoutSessionId
  });
}

export async function getQualityCustomerProfile(telegramUserId) {
  return dbAction("get_quality_customer_profile", {
    telegram_user_id: telegramUserId
  });
}

export async function upsertQualityCustomerProfile(user, profile) {
  return dbAction("upsert_quality_customer_profile", {
    user,
    profile
  });
}

export async function getQualityPhysicalFulfillment(telegramUserId) {
  return dbAction("get_quality_physical_fulfillment", {
    telegram_user_id: telegramUserId
  });
}

export async function upsertQualityPhysicalFulfillment(user, shipping) {
  return dbAction("upsert_quality_physical_fulfillment", {
    user,
    shipping
  });
}

export async function createQualitySupportTicket(user, ticket) {
  return dbAction("create_quality_support_ticket", {
    user,
    ticket
  });
}

export async function listQualitySupportTickets(telegramUserId, limit = 10) {
  return (
    (await dbAction("list_quality_support_tickets", {
      telegram_user_id: telegramUserId,
      limit
    })) || []
  );
}

export async function getQualityMembership(telegramUserId) {
  return dbAction("get_quality_membership", { telegram_user_id: telegramUserId });
}

export async function getQualityChannelLinkStatus(telegramUserId) {
  return dbAction("get_quality_channel_link_status", {
    telegram_user_id: telegramUserId
  });
}

export async function getQualityEmergencyAudit(telegramUserId) {
  return dbAction("get_quality_emergency_audit", {
    telegram_user_id: telegramUserId
  });
}

export async function saveQualityEmergencyAudit(telegramUserId, payload) {
  return dbAction("save_quality_emergency_audit", {
    telegram_user_id: telegramUserId,
    payload
  });
}

export async function createQualityEmergencyEvidenceUrl(telegramUserId, path) {
  return dbAction("create_quality_emergency_evidence_url", {
    telegram_user_id: telegramUserId,
    path
  });
}

export async function getQualityEmergencyAccess(telegramUserId) {
  return dbAction("get_quality_emergency_access", {
    telegram_user_id: telegramUserId
  });
}

export async function recordQualityEmergencyPurchase(telegramUserId, payment) {
  return dbAction("record_quality_emergency_purchase", {
    telegram_user_id: telegramUserId,
    payment
  });
}

export async function reserveQualityEmergencyAi(telegramUserId, requestKind) {
  return dbAction("reserve_quality_emergency_ai", {
    telegram_user_id: telegramUserId,
    request_kind: requestKind
  });
}

export async function settleQualityEmergencyAi(usageId, payload = {}) {
  return dbAction("settle_quality_emergency_ai", {
    usage_id: usageId,
    model: payload.model || "",
    input_tokens: Number(payload.input_tokens || 0),
    output_tokens: Number(payload.output_tokens || 0),
    estimated_provider_cost_grosz: Number(payload.estimated_provider_cost_grosz || 0),
    success: Boolean(payload.success)
  });
}

export async function createQualityChannelLinkIntent(telegramUserId, token) {
  return dbAction("create_quality_channel_link_intent", {
    telegram_user_id: telegramUserId,
    token
  });
}

export async function completeQualityChannelLink(webUserId, authUserId, token) {
  return dbAction("complete_quality_channel_link_intent", {
    web_user_id: webUserId,
    auth_user_id: authUserId,
    token
  });
}

export async function getQualityAssistantStatus(telegramUserId) {
  return dbAction("get_quality_assistant_status", { telegram_user_id: telegramUserId });
}

export async function startQualityAssistantSession(telegramUserId, specialist) {
  return dbAction("start_quality_assistant_session", { telegram_user_id: telegramUserId, specialist });
}

export async function heartbeatQualityAssistantSession(telegramUserId) {
  return dbAction("heartbeat_quality_assistant_session", { telegram_user_id: telegramUserId });
}

export async function stopQualityAssistantSession(telegramUserId) {
  return dbAction("stop_quality_assistant_session", { telegram_user_id: telegramUserId });
}

export async function listQualityAssistantMessages(telegramUserId, specialist) {
  return (await dbAction("list_quality_assistant_messages", { telegram_user_id: telegramUserId, specialist })) || [];
}

const USAGE_URL = process.env.SUPABASE_USAGE_URL || EDGE_URL.replace(/creator-platform-(db|gw)$/, "quality-usage");

async function countViaUsageFunction(telegramUserId, sinceIso) {
  const token = getToken();
  if (!token) return null;
  const response = await fetch(USAGE_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-bot-secret": botSecret(token) },
    body: JSON.stringify({ action: "count_quality_assistant_user_messages", telegram_user_id: telegramUserId, since: sinceIso })
  });
  const data = await response.json().catch(() => null);
  const count = Number(data?.data?.count);
  return response.ok && data?.ok && Number.isFinite(count) ? count : null;
}

export async function countQualityAssistantUserMessagesSince(telegramUserId, sinceIso, specialists = []) {
  try {
    const direct = await countViaUsageFunction(telegramUserId, sinceIso);
    if (direct !== null) return direct;
  } catch {}
  try {
    const data = await dbAction("count_quality_assistant_user_messages", { telegram_user_id: telegramUserId, since: sinceIso });
    const count = Number(data?.count);
    if (Number.isFinite(count)) return count;
  } catch (error) {
    if (!/unknown action|unsupported action|invalid action/i.test(String(error?.message || ""))) throw error;
  }
  // Fallback for an older database bridge: count from the recent history of every specialist.
  const since = Date.parse(sinceIso);
  const lists = await Promise.all(specialists.map((s) => listQualityAssistantMessages(telegramUserId, s).catch(() => [])));
  return lists.flat().filter((m) => m?.role === "user" && Date.parse(m?.created_at || 0) >= since).length;
}

export async function saveQualityAssistantMessage(telegramUserId, specialist, role, content, sourceMeta = {}) {
  return dbAction("save_quality_assistant_message", {
    telegram_user_id: telegramUserId,
    specialist,
    role,
    content,
    source_meta: sourceMeta
  });
}

// Compatibility exports for the original creator-platform admin surface.
export async function getCreatorByTelegramUserId(telegramUserId) { return dbAction("get_creator", { telegram_user_id: telegramUserId }); }
export async function ensureCreator(user) { if (!user?.id) return null; return dbAction("ensure_creator", { user }); }
export async function listPlans(creatorId) { return (await dbAction("list_plans", { creator_id: creatorId })) || []; }
export async function listPublicPlans(creatorId) { return (await dbAction("list_public_plans", { creator_id: creatorId })) || []; }
export async function getPlan(planId) { return dbAction("get_plan", { plan_id: planId }); }
export async function createPlan(creatorId, plan) { return dbAction("create_plan", { creator_id: creatorId, plan }); }
export async function recordSuccessfulPayment(user, payment) { return dbAction("record_successful_payment", { user, payment }); }
export async function getUserSubscriptions(telegramUserId) { return (await dbAction("get_user_subscriptions", { telegram_user_id: telegramUserId })) || []; }
export async function listCommunities(creatorId) { return (await dbAction("list_communities", { creator_id: creatorId })) || []; }
export async function createCommunity(creatorId, community) { return dbAction("create_community", { creator_id: creatorId, community }); }
export async function getPlanCommunities(planId) { return (await dbAction("get_plan_communities", { plan_id: planId })) || []; }
export async function setPlanCommunity(planId, communityId, enabled) { return dbAction("set_plan_community", { plan_id: planId, community_id: communityId, enabled }); }
export async function expireDueSubscriptions() { return (await dbAction("expire_due_subscriptions")) || []; }
export async function getSubscription(subscriptionId, telegramUserId) { return dbAction("get_subscription", { subscription_id: subscriptionId, telegram_user_id: telegramUserId }); }
export async function setSubscriptionAutoRenew(subscriptionId, telegramUserId, autoRenew) { return dbAction("set_subscription_auto_renew", { subscription_id: subscriptionId, telegram_user_id: telegramUserId, auto_renew: autoRenew }); }
export async function listCreatorCustomers(creatorId) { return (await dbAction("list_creator_customers", { creator_id: creatorId })) || []; }
export async function getCreatorStats(creatorId) { return (await dbAction("get_creator_stats", { creator_id: creatorId })) || { gross_stars: 0, gross_stars_30d: 0, payment_count: 0, payment_count_30d: 0, unique_buyers: 0, active_subscriptions: 0 }; }
export async function getSession(telegramUserId) { return dbAction("get_session", { telegram_user_id: telegramUserId }); }
export async function setSession(telegramUserId, state, data = {}) { return dbAction("set_session", { telegram_user_id: telegramUserId, state, data }); }
export async function clearSession(telegramUserId) { await dbAction("clear_session", { telegram_user_id: telegramUserId }); }

const ACCOUNTANT_EDGE_URL = "https://ixivedtgqgryawxsxnqd.supabase.co/functions/v1/quality-accountant-db";
async function accountantAction(action,payload={}){
  const token=getToken(); if(!token) throw new Error("TELEGRAM_BOT_TOKEN is not configured");
  const response=await fetch(ACCOUNTANT_EDGE_URL,{method:"POST",headers:{"Content-Type":"application/json","x-bot-secret":botSecret(token)},body:JSON.stringify({action,...payload})});
  const data=await response.json(); if(!response.ok||!data?.ok) throw new Error(data?.error||`Accountant bridge failed with HTTP ${response.status}`); return data.data??null;
}
export async function claimQualityAccountantOwner(telegramUserId){return accountantAction("claim_owner",{telegram_user_id:telegramUserId})}
export async function getQualityAccountingSummary(telegramUserId,year,quarter,authUserId=null){return accountantAction("summary",{telegram_user_id:telegramUserId,year,quarter,auth_user_id:authUserId||null})}
export async function getQualityOwnerUsers(telegramUserId,authUserId=null){return accountantAction("users_overview",{telegram_user_id:telegramUserId,auth_user_id:authUserId||null})}
export async function recordQualityAccountingCost(telegramUserId,amountGrosz,description,documentRef,authUserId=null){return accountantAction("cost",{telegram_user_id:telegramUserId,amount_grosz:amountGrosz,description,document_ref:documentRef,auth_user_id:authUserId||null})}
export async function reconcileQualityAccountingReceipt(telegramUserId,ledgerId,pitReceivedGrosz,authUserId=null){return accountantAction("reconcile",{telegram_user_id:telegramUserId,ledger_id:ledgerId,pit_received_grosz:pitReceivedGrosz,auth_user_id:authUserId||null})}


const MARKET_AUDIT_EDGE_URL = "https://ixivedtgqgryawxsxnqd.supabase.co/functions/v1/market-audit-db";

async function marketAuditAction(action, payload = {}) {
  const token = getToken();
  if (!token) throw new Error("TELEGRAM_BOT_TOKEN is not configured");

  const response = await fetch(MARKET_AUDIT_EDGE_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-bot-secret": botSecret(token)
    },
    body: JSON.stringify({ action, ...payload })
  });

  const data = await response.json();
  if (!response.ok || !data?.ok) {
    throw new Error(data?.error || `Market audit bridge failed with HTTP ${response.status}`);
  }
  return data.data ?? null;
}

export async function getMarketAuditSummary() {
  return marketAuditAction("summary");
}

export async function listMarketAuditCases(limit = 20) {
  return marketAuditAction("list_cases", { limit });
}

export async function getMarketAuditCase(caseId) {
  return marketAuditAction("get_case", { case_id: caseId });
}

export async function createMarketAuditCase(signal, actor = "WORKER") {
  return marketAuditAction("create_case", { signal, actor });
}

export async function addMarketAuditObservation(caseId, observation, actor = "SYSTEM") {
  return marketAuditAction("add_observation", { case_id: caseId, observation, actor });
}

export async function closeMarketAuditCase(caseId, quality = {}, actor = "PROFESSOR") {
  return marketAuditAction("close_case", { case_id: caseId, quality, actor });
}

export async function updateMarketAuditQuality(caseId, quality, actor = "ANDY") {
  return marketAuditAction("update_quality", { case_id: caseId, quality, actor });
}

// Dokumenty dedykowane (VIP): atomowe zużycie jednego dokumentu z limitu planu (brama creator-platform-gw).
export async function useQualityCustomDoc(telegramUserId, limit) {
  return dbAction("use_quality_custom_doc", { telegram_user_id: telegramUserId, limit });
}

// Kolejka zadań VIP (Bielik na telefonie, zapas: AI w chmurze).
// Uczenie się analizy etykiet (oceny ustaleń i lekcje) – brama creator-platform-gw.
export const saveLabelFeedback = (telegramUserId, feedback) => dbAction("save_label_feedback", { telegram_user_id: telegramUserId, feedback });
export const listLabelFeedback = (telegramUserId, jobId) => dbAction("list_label_feedback", { telegram_user_id: telegramUserId, job_id: jobId });
export const listLabelLessons = (opts = {}) => dbAction("list_label_lessons", opts);
export const setLabelLesson = (lessonId, status, lessonAction, note) => dbAction("set_label_lesson", { lesson_id: lessonId, status, lesson_action: lessonAction, note });
export const createQualityJob = (telegramUserId, kind, title, input) => dbAction("create_quality_job", { telegram_user_id: telegramUserId, kind, title, input });
export const listQualityJobs = (telegramUserId, kind, limit = 20) => dbAction("list_quality_jobs", { telegram_user_id: telegramUserId, kind, limit });
export const getQualityJob = (telegramUserId, jobId) => dbAction("get_quality_job", { telegram_user_id: telegramUserId, job_id: jobId });
export const claimQualityJob = (skip = [], lockSeconds = 75) => dbAction("claim_quality_job", { skip, lock_seconds: lockSeconds });
export const saveQualityJob = (jobId, patch) => dbAction("save_quality_job", { job_id: jobId, patch });
export const qualityJobStats = () => dbAction("quality_job_stats", {});

// Tłumaczenia angielskie treści powstających na bieżąco (alerty, raporty etykiet).
export async function getTranslations(keys) {
  return dbAction("get_translations", { keys });
}
export async function saveTranslations(rows) {
  return dbAction("save_translations", { rows });
}
