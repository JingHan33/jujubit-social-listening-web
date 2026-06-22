(function () {
  "use strict";

  const CASE_STORAGE_KEY = "jujubit-social-listening-web-records-v1";
  const KEYWORD_STORAGE_KEY = "jujubit-keyword-library-v1";
  const TARGET_STORAGE_KEY = "jujubit-monitoring-targets-v1";
  const BRIEF_STORAGE_KEY = "jujubit-research-brief-v1";

  const CASE_FIELDS = [
    "platform",
    "source_or_account",
    "url",
    "published_date",
    "collection_date",
    "title_or_caption",
    "visible_metrics",
    "likes",
    "comments",
    "shares",
    "saves",
    "views",
    "content_format",
    "topic",
    "hook_text",
    "hook_type",
    "cta_text",
    "cta_type",
    "pain_point",
    "mention_type",
    "sentiment",
    "sentiment_reason",
    "risk_level",
    "risk_type",
    "urgency",
    "brand_relevance",
    "recommended_response",
    "competitor_name",
    "competitor_category",
    "content_angle",
    "offer_or_product",
    "audience_reaction",
    "competitor_strength",
    "competitor_weakness",
    "jujubit_counter_angle",
    "opportunity_type",
    "demand_signal",
    "trust_barrier",
    "education_gap",
    "viral_format",
    "suggested_content_angle",
    "why_it_works",
    "jujubit_takeaway",
    "notes"
  ];
  const COMPUTED_FIELDS = [
    "engagement_score",
    "risk_score",
    "risk_score_label",
    "matched_keyword_groups",
    "matched_risk_keywords",
    "sample_quality_score",
    "suggested_priority"
  ];
  const CSV_FIELDS = CASE_FIELDS.concat(COMPUTED_FIELDS);
  const NUMERIC_FIELDS = ["likes", "comments", "shares", "saves", "views"];
  const CASE_DEFAULTS = {
    mention_type: "category_discussion",
    sentiment: "unclear",
    risk_level: "none",
    risk_type: "none",
    urgency: "monitor_only",
    brand_relevance: "category_level"
  };
  const SEARCH_FIELDS = CASE_FIELDS.filter((field) => !NUMERIC_FIELDS.includes(field));

  const KEYWORD_FIELDS = [
    "keyword_group_name",
    "keyword_group_type",
    "keywords",
    "platforms_to_check",
    "search_notes",
    "priority"
  ];
  const TARGET_FIELDS = [
    "target_type",
    "target_name",
    "target_keywords",
    "target_platforms",
    "tracking_purpose",
    "priority",
    "status",
    "owner_notes"
  ];

  const TAXONOMY = {
    platform: ["TikTok", "Instagram", "Reddit", "YouTube Shorts", "Pinterest", "Xiaohongshu", "Other"],
    content_format: ["before_after", "process_demo", "unboxing", "reaction", "educational_explainer", "meme", "community_question", "product_showcase", "comparison", "gift_guide", "tutorial", "ugc_showcase"],
    topic: ["pet_figurine", "dnd_miniature", "custom_figurine", "art_toy", "keycap", "anime_character", "couple_gift", "birthday_gift", "desk_decor", "ai_3d_model", "photo_to_3d", "text_to_3d", "sketch_to_3d", "personalized_gift", "material_quality", "price", "workflow"],
    hook_type: ["before_after_transformation", "emotional_hook", "problem_solution", "curiosity_gap", "process_reveal", "shock_or_surprise", "gift_scenario", "community_question", "technical_explainer", "trend_based"],
    cta_type: ["comment_idea", "ask_question", "visit_link", "follow_for_more", "share_with_friend", "save_for_later", "join_discussion", "no_cta"],
    pain_point: ["no_modeling_skills", "price_uncertainty", "likeness_concern", "quality_concern", "material_confusion", "delivery_time", "workflow_confusion", "gift_decision_anxiety", "trust_issue", "platform_confusion", "no_clear_use_case"],
    mention_type: ["brand_mention", "competitor_mention", "category_discussion", "user_complaint", "product_question", "trend_discussion", "community_discussion", "creator_content"],
    sentiment: ["positive", "neutral", "negative", "mixed", "unclear"],
    risk_level: ["none", "low", "medium", "high", "critical"],
    risk_type: ["none", "product_quality", "price", "delivery", "trust", "copyright", "privacy", "safety", "misinformation", "community_backlash", "platform_policy"],
    urgency: ["monitor_only", "respond_when_needed", "prepare_response", "escalate"],
    brand_relevance: ["direct", "indirect", "category_level", "competitor_only", "irrelevant"],
    opportunity_type: ["demand_signal", "trust_barrier", "education_gap", "viral_format", "community_entry", "competitor_gap", "risk_response"],
    keyword_group_type: ["brand_keywords", "category_keywords", "use_case_keywords", "pain_point_keywords", "risk_keywords", "competitor_keywords", "trend_keywords"],
    target_type: ["own_brand", "competitor", "keyword_cluster", "pain_point", "risk_topic", "platform_community", "creator", "trend"],
    priority: ["high", "medium", "low"],
    status: ["active", "paused", "archived"]
  };

  const DEFAULT_KEYWORDS = [
    { keyword_group_name: "Brand Keywords", keyword_group_type: "brand_keywords", keywords: "Jujubit, juju bit, jujubit ai", platforms_to_check: "TikTok, Instagram, Xiaohongshu, Reddit", search_notes: "Track direct brand mentions and spelling variations.", priority: "high" },
    { keyword_group_name: "Category Keywords", keyword_group_type: "category_keywords", keywords: "AI figurine, custom figurine, 3D printed gift", platforms_to_check: "TikTok, YouTube Shorts, Pinterest", search_notes: "Track category demand and content formats.", priority: "high" },
    { keyword_group_name: "Use Case Keywords", keyword_group_type: "use_case_keywords", keywords: "pet figurine, DND miniature, custom keycap", platforms_to_check: "Reddit, Xiaohongshu, Pinterest", search_notes: "Track high-fit use cases.", priority: "medium" },
    { keyword_group_name: "Risk Keywords", keyword_group_type: "risk_keywords", keywords: "scam, fake, copyright, stolen art, bad quality", platforms_to_check: "Reddit, TikTok, Xiaohongshu", search_notes: "Use for manual risk checks only.", priority: "high" },
    { keyword_group_name: "Competitor Keywords", keyword_group_type: "competitor_keywords", keywords: "Hero Forge, Bambu Lab, Etsy custom figurine", platforms_to_check: "Reddit, YouTube Shorts, TikTok", search_notes: "Track competitor positioning and user reactions.", priority: "medium" }
  ];

  const dom = {};
  let records = [];
  let keywords = [];
  let targets = [];
  let editingIndex = null;
  let keywordEditingIndex = null;
  let targetEditingIndex = null;
  let toastTimer = null;

  document.addEventListener("DOMContentLoaded", init);

  function init() {
    cacheDom();
    populateAllSelects();
    records = loadArray(CASE_STORAGE_KEY, []).map(normalizeCase);
    keywords = loadArray(KEYWORD_STORAGE_KEY, DEFAULT_KEYWORDS).map(normalizeKeyword);
    targets = loadArray(TARGET_STORAGE_KEY, []).map(normalizeTarget);
    loadBrief();
    bindEvents();
    resetCaseForm();
    resetKeywordForm();
    resetTargetForm();
    render();
    generateAllReports();
  }

  function cacheDom() {
    [
      "newExampleBtn", "csvFileInput", "exportCsvBtn", "clearAllBtn", "saveBriefBtn",
      "briefGoal", "briefScope", "briefQuestions",
      "highRiskCount", "negativeCount", "prepareResponseCount", "escalateCount", "commonRiskType", "directBrandNegativeCount", "alertList",
      "topRiskScore", "highPriorityCount", "keywordMatchCount", "incompleteCaseCount", "riskQueueList", "keywordMatchList", "fieldGapList", "samplingPlanList", "searchKeywordGroup", "manualSearchKeyword", "generateSearchLinksBtn", "searchLinksList",
      "totalExamples", "platformsCovered", "topPlatform", "topTopic", "topFormat", "topPainPoint", "avgEngagement",
      "platformCounts", "topicCounts", "formatCounts", "painPointCounts", "sentimentCounts", "riskLevelCounts", "riskTypeCounts", "urgencyCounts", "brandRelevanceCounts", "mentionTypeCounts", "competitorCounts", "opportunityCounts",
      "exampleForm", "editingIndex", "formHeading", "resetFormBtn", "deleteEditingBtn", "saveExampleBtn", "urlWarning",
      "searchInput", "filterPlatform", "filterFormat", "filterTopic", "filterHookType", "filterCtaType", "filterPainPoint", "filterSentiment", "filterRiskLevel", "filterUrgency", "filterBrandRelevance", "filterMentionType", "filterOpportunityType", "statusBar", "recordsTableBody",
      "keywordForm", "keywordEditingIndex", "keyword_group_name", "keyword_group_type", "keywords", "platforms_to_check", "search_notes", "keyword_priority", "saveKeywordBtn", "resetKeywordBtn", "exportKeywordsCsvBtn", "exportKeywordsJsonBtn", "keywordTableBody",
      "targetForm", "targetEditingIndex", "target_type", "target_name", "target_keywords", "target_platforms", "tracking_purpose", "target_priority", "target_status", "owner_notes", "saveTargetBtn", "resetTargetBtn", "targetTableBody",
      "generateWeeklyBtn", "generateOpinionBtn", "generateContentPlanBtn", "weeklyReport", "opinionReport", "contentPlanReport", "toast"
    ].concat(CASE_FIELDS).forEach((id) => {
      dom[id] = document.getElementById(id);
    });
  }

  function populateAllSelects() {
    populateSelect(dom.platform, TAXONOMY.platform, "选择平台");
    populateSelect(dom.content_format, TAXONOMY.content_format, "选择内容形式");
    populateSelect(dom.topic, TAXONOMY.topic, "选择主题");
    populateSelect(dom.hook_type, TAXONOMY.hook_type, "选择 Hook 类型");
    populateSelect(dom.cta_type, TAXONOMY.cta_type, "选择 CTA 类型");
    populateSelect(dom.pain_point, TAXONOMY.pain_point, "选择用户痛点");
    populateSelect(dom.mention_type, TAXONOMY.mention_type, "选择提及类型");
    populateSelect(dom.sentiment, TAXONOMY.sentiment, "选择情绪");
    populateSelect(dom.risk_level, TAXONOMY.risk_level, "选择风险等级");
    populateSelect(dom.risk_type, TAXONOMY.risk_type, "选择风险类型");
    populateSelect(dom.urgency, TAXONOMY.urgency, "选择紧急程度");
    populateSelect(dom.brand_relevance, TAXONOMY.brand_relevance, "选择品牌相关性");
    populateSelect(dom.opportunity_type, TAXONOMY.opportunity_type, "选择机会类型");

    populateSelect(dom.filterPlatform, TAXONOMY.platform, "全部平台");
    populateSelect(dom.filterFormat, TAXONOMY.content_format, "全部形式");
    populateSelect(dom.filterTopic, TAXONOMY.topic, "全部主题");
    populateSelect(dom.filterHookType, TAXONOMY.hook_type, "全部 Hook");
    populateSelect(dom.filterCtaType, TAXONOMY.cta_type, "全部 CTA");
    populateSelect(dom.filterPainPoint, TAXONOMY.pain_point, "全部痛点");
    populateSelect(dom.filterSentiment, TAXONOMY.sentiment, "全部情绪");
    populateSelect(dom.filterRiskLevel, TAXONOMY.risk_level, "全部风险");
    populateSelect(dom.filterUrgency, TAXONOMY.urgency, "全部紧急程度");
    populateSelect(dom.filterBrandRelevance, TAXONOMY.brand_relevance, "全部品牌相关");
    populateSelect(dom.filterMentionType, TAXONOMY.mention_type, "全部提及类型");
    populateSelect(dom.filterOpportunityType, TAXONOMY.opportunity_type, "全部机会类型");

    populateSelect(dom.keyword_group_type, TAXONOMY.keyword_group_type, "选择关键词组类型");
    populateSelect(dom.keyword_priority, TAXONOMY.priority, "选择优先级");
    populateSelect(dom.target_type, TAXONOMY.target_type, "选择对象类型");
    populateSelect(dom.target_priority, TAXONOMY.priority, "选择优先级");
    populateSelect(dom.target_status, TAXONOMY.status, "选择状态");
  }

  function populateSelect(select, values, placeholder) {
    select.innerHTML = "";
    const empty = document.createElement("option");
    empty.value = "";
    empty.textContent = placeholder;
    select.appendChild(empty);
    values.forEach((value) => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = formatLabel(value);
      select.appendChild(option);
    });
  }

  function bindEvents() {
    dom.exampleForm.addEventListener("submit", saveCase);
    dom.url.addEventListener("input", handleUrlInput);
    dom.resetFormBtn.addEventListener("click", resetCaseForm);
    dom.newExampleBtn.addEventListener("click", resetCaseForm);
    dom.deleteEditingBtn.addEventListener("click", deleteEditingCase);
    dom.exportCsvBtn.addEventListener("click", exportCasesCsv);
    dom.csvFileInput.addEventListener("change", importCasesCsv);
    dom.clearAllBtn.addEventListener("click", clearAllCases);
    dom.recordsTableBody.addEventListener("click", handleCaseAction);
    dom.saveBriefBtn.addEventListener("click", saveBrief);

    filterControls().forEach((control) => {
      control.addEventListener("input", render);
      control.addEventListener("change", render);
    });

    dom.keywordForm.addEventListener("submit", saveKeyword);
    dom.resetKeywordBtn.addEventListener("click", resetKeywordForm);
    dom.exportKeywordsCsvBtn.addEventListener("click", exportKeywordsCsv);
    dom.exportKeywordsJsonBtn.addEventListener("click", exportKeywordsJson);
    dom.keywordTableBody.addEventListener("click", handleKeywordAction);

    dom.targetForm.addEventListener("submit", saveTarget);
    dom.resetTargetBtn.addEventListener("click", resetTargetForm);
    dom.targetTableBody.addEventListener("click", handleTargetAction);
    dom.generateSearchLinksBtn.addEventListener("click", renderSearchLinks);
    dom.searchKeywordGroup.addEventListener("change", renderSearchLinks);

    dom.generateWeeklyBtn.addEventListener("click", () => { dom.weeklyReport.value = buildWeeklyReport(); });
    dom.generateOpinionBtn.addEventListener("click", () => { dom.opinionReport.value = buildOpinionReport(); });
    dom.generateContentPlanBtn.addEventListener("click", () => { dom.contentPlanReport.value = buildContentPlanReport(); });
    document.querySelectorAll("[data-copy-report]").forEach((button) => {
      button.addEventListener("click", () => copyTextArea(button.dataset.copyReport));
    });
  }

  function filterControls() {
    return [
      dom.searchInput, dom.filterPlatform, dom.filterFormat, dom.filterTopic, dom.filterHookType, dom.filterCtaType,
      dom.filterPainPoint, dom.filterSentiment, dom.filterRiskLevel, dom.filterUrgency, dom.filterBrandRelevance,
      dom.filterMentionType, dom.filterOpportunityType
    ];
  }

  function loadArray(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback.slice();
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : fallback.slice();
    } catch (error) {
      return fallback.slice();
    }
  }

  function persistCases() {
    localStorage.setItem(CASE_STORAGE_KEY, JSON.stringify(records));
  }

  function persistKeywords() {
    localStorage.setItem(KEYWORD_STORAGE_KEY, JSON.stringify(keywords));
  }

  function persistTargets() {
    localStorage.setItem(TARGET_STORAGE_KEY, JSON.stringify(targets));
  }

  function normalizeCase(record) {
    const normalized = {};
    CASE_FIELDS.forEach((field) => {
      const value = record && record[field] !== undefined && record[field] !== null ? record[field] : CASE_DEFAULTS[field] || "";
      normalized[field] = NUMERIC_FIELDS.includes(field) ? normalizeNumber(value) : String(value).trim();
    });
    if (!normalized.mention_type) normalized.mention_type = CASE_DEFAULTS.mention_type;
    if (!normalized.sentiment) normalized.sentiment = CASE_DEFAULTS.sentiment;
    if (!normalized.risk_level) normalized.risk_level = CASE_DEFAULTS.risk_level;
    if (!normalized.risk_type) normalized.risk_type = CASE_DEFAULTS.risk_type;
    if (!normalized.urgency) normalized.urgency = CASE_DEFAULTS.urgency;
    if (!normalized.brand_relevance) normalized.brand_relevance = CASE_DEFAULTS.brand_relevance;
    return normalized;
  }

  function normalizeKeyword(item) {
    const normalized = {};
    KEYWORD_FIELDS.forEach((field) => {
      const sourceField = field === "priority" ? item.priority || item.keyword_priority : item[field];
      normalized[field] = String(sourceField || "").trim();
    });
    if (!normalized.priority) normalized.priority = "medium";
    return normalized;
  }

  function normalizeTarget(item) {
    const normalized = {};
    TARGET_FIELDS.forEach((field) => {
      const sourceField = field === "priority" ? item.priority || item.target_priority : field === "status" ? item.status || item.target_status : item[field];
      normalized[field] = String(sourceField || "").trim();
    });
    if (!normalized.priority) normalized.priority = "medium";
    if (!normalized.status) normalized.status = "active";
    return normalized;
  }

  function normalizeNumber(value) {
    const number = Number(String(value || "").replace(/,/g, "").trim());
    return Number.isFinite(number) && number > 0 ? String(Math.round(number)) : "0";
  }

  function loadBrief() {
    try {
      const brief = JSON.parse(localStorage.getItem(BRIEF_STORAGE_KEY) || "{}");
      dom.briefGoal.value = brief.goal || "";
      dom.briefScope.value = brief.scope || "";
      dom.briefQuestions.value = brief.questions || "";
    } catch (error) {
      dom.briefGoal.value = "";
      dom.briefScope.value = "";
      dom.briefQuestions.value = "";
    }
  }

  function saveBrief() {
    localStorage.setItem(BRIEF_STORAGE_KEY, JSON.stringify({
      goal: dom.briefGoal.value.trim(),
      scope: dom.briefScope.value.trim(),
      questions: dom.briefQuestions.value.trim()
    }));
    generateAllReports();
    showToast("研究目标已保存。");
  }

  function resetCaseForm() {
    editingIndex = null;
    dom.exampleForm.reset();
    dom.collection_date.value = getTodayString();
    dom.mention_type.value = CASE_DEFAULTS.mention_type;
    dom.sentiment.value = CASE_DEFAULTS.sentiment;
    dom.risk_level.value = CASE_DEFAULTS.risk_level;
    dom.risk_type.value = CASE_DEFAULTS.risk_type;
    dom.urgency.value = CASE_DEFAULTS.urgency;
    dom.brand_relevance.value = CASE_DEFAULTS.brand_relevance;
    dom.editingIndex.value = "";
    dom.formHeading.textContent = "新增社媒与舆情案例";
    dom.saveExampleBtn.textContent = "保存案例";
    dom.deleteEditingBtn.hidden = true;
    setUrlWarning("", "");
  }

  function saveCase(event) {
    event.preventDefault();
    const record = readCaseForm();
    if (!record.url) {
      showToast("请填写 URL。");
      return;
    }
    if (!record.platform) record.platform = detectPlatform(record.url) || "Other";
    if (!record.collection_date) record.collection_date = getTodayString();

    if (editingIndex === null) {
      records.unshift(record);
      showToast("案例已保存。");
    } else {
      records[editingIndex] = record;
      showToast("案例已更新。");
    }
    persistCases();
    resetCaseForm();
    render();
    generateAllReports();
  }

  function readCaseForm() {
    const record = {};
    CASE_FIELDS.forEach((field) => {
      record[field] = dom[field].value;
    });
    return normalizeCase(record);
  }

  function fillCaseForm(record, index) {
    editingIndex = index;
    CASE_FIELDS.forEach((field) => {
      dom[field].value = record[field] || "";
    });
    dom.editingIndex.value = String(index);
    dom.formHeading.textContent = "编辑社媒与舆情案例";
    dom.saveExampleBtn.textContent = "更新案例";
    dom.deleteEditingBtn.hidden = false;
    handleUrlInput();
    dom.exampleForm.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function deleteEditingCase() {
    if (editingIndex === null) return;
    if (!window.confirm("确定删除这条案例吗？")) return;
    records.splice(editingIndex, 1);
    persistCases();
    resetCaseForm();
    render();
    generateAllReports();
    showToast("案例已删除。");
  }

  function handleUrlInput() {
    const rawUrl = dom.url.value.trim();
    if (!rawUrl) {
      setUrlWarning("", "");
      return;
    }
    const platform = detectPlatform(rawUrl);
    const duplicateIndex = findDuplicateUrlIndex(rawUrl, editingIndex);
    if (platform) {
      dom.platform.value = platform;
      const source = detectSource(rawUrl, platform);
      if (source && !dom.source_or_account.value.trim()) dom.source_or_account.value = source;
    }
    if (duplicateIndex !== -1) {
      setUrlWarning("这条 URL 已存在。", "error");
    } else if (platform) {
      setUrlWarning("已识别平台：" + platform, "");
    } else {
      setUrlWarning("未识别平台，请手动选择。", "warning");
    }
  }

  function setUrlWarning(message, level) {
    dom.urlWarning.textContent = message;
    dom.urlWarning.className = level ? "field-help " + level : "field-help";
  }

  function detectPlatform(rawUrl) {
    const url = parseUrl(rawUrl);
    if (!url) return "";
    const host = url.hostname.replace(/^www\./, "").toLowerCase();
    if (host.includes("tiktok.com")) return "TikTok";
    if (host.includes("instagram.com")) return "Instagram";
    if (host.includes("reddit.com") || host === "redd.it") return "Reddit";
    if (host.includes("youtube.com") || host === "youtu.be") return "YouTube Shorts";
    if (host.includes("pinterest.") || host === "pin.it") return "Pinterest";
    if (host.includes("xiaohongshu.com") || host.includes("xhslink.com")) return "Xiaohongshu";
    return "";
  }

  function detectSource(rawUrl, platform) {
    const url = parseUrl(rawUrl);
    if (!url) return "";
    const segments = url.pathname.split("/").filter(Boolean);
    if (platform === "TikTok") return segments.find((segment) => segment.startsWith("@")) || "";
    if (platform === "Instagram") {
      const first = segments[0] || "";
      return first && !["p", "reel", "stories", "tv"].includes(first) ? "@" + first.replace(/^@/, "") : "";
    }
    if (platform === "Reddit") {
      if (segments[0] === "r" && segments[1]) return "r/" + segments[1];
      if (segments[0] === "user" && segments[1]) return "u/" + segments[1];
    }
    if (platform === "YouTube Shorts") return segments.find((segment) => segment.startsWith("@")) || "";
    if (platform === "Pinterest") return segments[0] && segments[0] !== "pin" ? segments[0] : "";
    return "";
  }

  function parseUrl(rawUrl) {
    const text = String(rawUrl || "").trim();
    if (!text) return null;
    const candidates = /^https?:\/\//i.test(text) ? [text] : [text, "https://" + text];
    for (const candidate of candidates) {
      try {
        return new URL(candidate);
      } catch (error) {
        // Try next candidate.
      }
    }
    return null;
  }

  function normalizeUrl(rawUrl) {
    const url = parseUrl(rawUrl);
    if (!url) return String(rawUrl || "").trim().replace(/\/+$/, "").toLowerCase();
    url.hash = "";
    url.hostname = url.hostname.replace(/^www\./, "").toLowerCase();
    url.pathname = url.pathname.replace(/\/+$/, "");
    Array.from(url.searchParams.keys()).forEach((key) => {
      const lower = key.toLowerCase();
      if (lower.startsWith("utm_") || ["fbclid", "gclid", "igsh", "igshid", "spm", "share_id"].includes(lower)) {
        url.searchParams.delete(key);
      }
    });
    url.searchParams.sort();
    return url.href.toLowerCase();
  }

  function findDuplicateUrlIndex(rawUrl, ignoreIndex) {
    const normalized = normalizeUrl(rawUrl);
    return records.findIndex((record, index) => {
      if (ignoreIndex !== null && index === ignoreIndex) return false;
      return normalizeUrl(record.url) === normalized;
    });
  }

  function render() {
    const filtered = getFilteredRecords();
    renderAlerts();
    renderAutomationAssistant();
    renderSummary();
    renderStatus(filtered.length);
    renderCaseTable(filtered);
    renderKeywordTable();
    renderTargetTable();
  }

  function getFilteredRecords() {
    const query = dom.searchInput.value.trim().toLowerCase();
    const filters = {
      platform: dom.filterPlatform.value,
      content_format: dom.filterFormat.value,
      topic: dom.filterTopic.value,
      hook_type: dom.filterHookType.value,
      cta_type: dom.filterCtaType.value,
      pain_point: dom.filterPainPoint.value,
      sentiment: dom.filterSentiment.value,
      risk_level: dom.filterRiskLevel.value,
      urgency: dom.filterUrgency.value,
      brand_relevance: dom.filterBrandRelevance.value,
      mention_type: dom.filterMentionType.value,
      opportunity_type: dom.filterOpportunityType.value
    };
    return records
      .map((record, index) => ({ record, index }))
      .filter(({ record }) => {
        for (const [field, value] of Object.entries(filters)) {
          if (value && record[field] !== value) return false;
        }
        if (!query) return true;
        return SEARCH_FIELDS.map((field) => record[field] || "").join(" ").toLowerCase().includes(query);
      });
  }

  function renderAlerts() {
    const highRisk = records.filter((record) => ["high", "critical"].includes(record.risk_level));
    const negative = records.filter((record) => record.sentiment === "negative");
    const prepare = records.filter((record) => record.urgency === "prepare_response");
    const escalate = records.filter((record) => record.urgency === "escalate");
    const directBrandNegative = records.filter((record) => record.sentiment === "negative" && record.brand_relevance === "direct");
    const riskCounts = countBy(records.filter((record) => record.risk_type !== "none"), "risk_type");
    const sensitive = records.filter((record) => ["copyright", "privacy", "trust", "misinformation"].includes(record.risk_type));

    dom.highRiskCount.textContent = formatNumber(highRisk.length);
    dom.negativeCount.textContent = formatNumber(negative.length);
    dom.prepareResponseCount.textContent = formatNumber(prepare.length);
    dom.escalateCount.textContent = formatNumber(escalate.length);
    dom.commonRiskType.textContent = formatLabel(getTopKey(riskCounts) || "暂无");
    dom.directBrandNegativeCount.textContent = formatNumber(directBrandNegative.length);

    const alerts = [];
    if (highRisk.length) alerts.push("高风险预警：" + highRisk.length + " 条样本为 high/critical，需要优先复核。");
    if (directBrandNegative.length) alerts.push("品牌负面预警：" + directBrandNegative.length + " 条直接品牌相关负面样本。");
    if (prepare.length || escalate.length) alerts.push("回应动作预警：" + (prepare.length + escalate.length) + " 条样本需要准备回应或升级处理。");
    if (sensitive.length) alerts.push("敏感风险预警：" + sensitive.length + " 条涉及 copyright/privacy/trust/misinformation。");

    const negativeTopicCounts = countBy(negative.filter((record) => record.topic), "topic");
    const patternTopic = Object.entries(negativeTopicCounts).find((entry) => entry[1] >= 2);
    if (patternTopic) alerts.push("模式预警：负面样本集中在主题 " + formatLabel(patternTopic[0]) + "，建议继续采样验证。");

    const negativeRiskCounts = countBy(negative.filter((record) => record.risk_type && record.risk_type !== "none"), "risk_type");
    const patternRisk = Object.entries(negativeRiskCounts).find((entry) => entry[1] >= 2);
    if (patternRisk) alerts.push("模式预警：负面样本重复出现风险类型 " + formatLabel(patternRisk[0]) + "。");

    dom.alertList.innerHTML = "";
    if (!alerts.length) {
      const item = document.createElement("li");
      item.className = "alert-ok";
      item.textContent = "当前没有触发规则预警。";
      dom.alertList.appendChild(item);
      return;
    }
    alerts.forEach((alert) => {
      const item = document.createElement("li");
      item.textContent = alert;
      dom.alertList.appendChild(item);
    });
  }

  function renderAutomationAssistant() {
    const scored = records.map((record, index) => ({
      record,
      index,
      riskScore: calculateRiskScore(record),
      riskLabel: getRiskScoreLabel(calculateRiskScore(record)),
      keywordMatches: getKeywordMatches(record),
      qualityScore: calculateSampleQualityScore(record)
    }));
    const highPriority = scored.filter((item) => getSuggestedPriority(item.record) === "high");
    const keywordMatched = scored.filter((item) => item.keywordMatches.groups.length);
    const incomplete = scored.filter((item) => getFieldGaps(item.record).length);

    dom.topRiskScore.textContent = formatNumber(scored.reduce((max, item) => Math.max(max, item.riskScore), 0));
    dom.highPriorityCount.textContent = formatNumber(highPriority.length);
    dom.keywordMatchCount.textContent = formatNumber(keywordMatched.length);
    dom.incompleteCaseCount.textContent = formatNumber(incomplete.length);

    renderRiskQueue(scored);
    renderKeywordMatchList(scored);
    renderFieldGapList(scored);
    renderSamplingPlan();
    renderSearchKeywordOptions();
  }

  function renderRiskQueue(scored) {
    const items = scored
      .filter((item) => item.riskScore > 0)
      .sort((a, b) => b.riskScore - a.riskScore || calculateEngagementScore(b.record) - calculateEngagementScore(a.record))
      .slice(0, 5);
    renderAssistantList(dom.riskQueueList, items.map((item) => {
      const title = item.record.title_or_caption || item.record.url || "Untitled";
      return "风险分 " + item.riskScore + " / " + formatLabel(item.riskLabel) + "：" + title;
    }), "暂无风险队列。");
  }

  function renderKeywordMatchList(scored) {
    const groupCounts = {};
    scored.forEach((item) => {
      item.keywordMatches.groups.forEach((group) => {
        groupCounts[group] = (groupCounts[group] || 0) + 1;
      });
    });
    const lines = topEntries(groupCounts, 6).map(([group, count]) => group + "：" + count + " 条命中");
    renderAssistantList(dom.keywordMatchList, lines, "暂无关键词命中。");
  }

  function renderFieldGapList(scored) {
    const gapCounts = {};
    scored.forEach((item) => {
      getFieldGaps(item.record).forEach((gap) => {
        gapCounts[gap] = (gapCounts[gap] || 0) + 1;
      });
    });
    const lines = topEntries(gapCounts, 6).map(([gap, count]) => gap + "：" + count + " 条");
    renderAssistantList(dom.fieldGapList, lines, "字段完整度良好。");
  }

  function renderSamplingPlan() {
    const lines = [];
    const activeTargets = targets.filter((target) => target.status === "active").sort(sortByPriority).slice(0, 4);
    const priorityKeywords = keywords.sort(sortByPriority).slice(0, 4);
    const lowCoverageTopics = TAXONOMY.topic
      .map((topic) => ({ topic, count: records.filter((record) => record.topic === topic).length }))
      .filter((item) => item.count === 0)
      .slice(0, 3);
    const riskTypes = topEntries(countBy(records.filter((record) => record.risk_type && record.risk_type !== "none"), "risk_type"), 3);

    if (priorityKeywords.length) {
      lines.push("优先检查关键词：" + priorityKeywords.map((item) => item.keyword_group_name).join("、"));
    }
    if (activeTargets.length) {
      lines.push("优先监听对象：" + activeTargets.map((item) => item.target_name).join("、"));
    }
    if (lowCoverageTopics.length) {
      lines.push("补充低覆盖主题：" + lowCoverageTopics.map((item) => formatLabel(item.topic)).join("、"));
    }
    if (riskTypes.length) {
      lines.push("继续复核风险类型：" + riskTypes.map(([risk]) => formatLabel(risk)).join("、"));
    }
    if (!lines.length) {
      lines.push("建议先补充关键词库和监听对象，再生成更具体的采样计划。");
    }
    renderAssistantList(dom.samplingPlanList, lines, "暂无采样计划。");
  }

  function renderAssistantList(list, lines, emptyText) {
    list.innerHTML = "";
    if (!lines.length) {
      const empty = document.createElement("li");
      empty.className = "muted";
      empty.textContent = emptyText;
      list.appendChild(empty);
      return;
    }
    lines.forEach((line) => {
      const item = document.createElement("li");
      item.textContent = line;
      list.appendChild(item);
    });
  }

  function renderSearchKeywordOptions() {
    const selected = dom.searchKeywordGroup.value;
    dom.searchKeywordGroup.innerHTML = "";
    const empty = document.createElement("option");
    empty.value = "";
    empty.textContent = "选择关键词组";
    dom.searchKeywordGroup.appendChild(empty);
    keywords.forEach((item, index) => {
      const option = document.createElement("option");
      option.value = String(index);
      option.textContent = item.keyword_group_name + "（" + formatLabel(item.keyword_group_type) + "）";
      dom.searchKeywordGroup.appendChild(option);
    });
    if ([...dom.searchKeywordGroup.options].some((option) => option.value === selected)) {
      dom.searchKeywordGroup.value = selected;
    }
  }

  function renderSearchLinks() {
    const terms = getSelectedSearchTerms();
    dom.searchLinksList.innerHTML = "";
    if (!terms.length) {
      renderAssistantList(dom.searchLinksList, ["请选择关键词组或输入关键词。"], "");
      return;
    }
    const keyword = terms[0];
    const links = buildPlatformSearchLinks(keyword);
    links.forEach((link) => {
      const item = document.createElement("li");
      item.innerHTML = '<a href="' + escapeHtml(link.url) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(link.label) + "</a>";
      dom.searchLinksList.appendChild(item);
    });
  }

  function getSelectedSearchTerms() {
    const manual = dom.manualSearchKeyword.value.trim();
    if (manual) return [manual];
    const selectedIndex = Number(dom.searchKeywordGroup.value);
    if (!Number.isInteger(selectedIndex) || !keywords[selectedIndex]) return [];
    return splitKeywords(keywords[selectedIndex].keywords).slice(0, 1);
  }

  function buildPlatformSearchLinks(keyword) {
    const encoded = encodeURIComponent(keyword);
    const tag = encodeURIComponent(keyword.replace(/\s+/g, ""));
    return [
      { label: "TikTok 搜索：" + keyword, url: "https://www.tiktok.com/search?q=" + encoded },
      { label: "Reddit 搜索：" + keyword, url: "https://www.reddit.com/search/?q=" + encoded },
      { label: "YouTube 搜索：" + keyword, url: "https://www.youtube.com/results?search_query=" + encoded },
      { label: "Pinterest 搜索：" + keyword, url: "https://www.pinterest.com/search/pins/?q=" + encoded },
      { label: "小红书搜索：" + keyword, url: "https://www.xiaohongshu.com/search_result?keyword=" + encoded },
      { label: "Instagram hashtag 参考：" + keyword, url: "https://www.instagram.com/explore/tags/" + tag + "/" }
    ];
  }

  function renderSummary() {
    const platformCounts = countBy(records, "platform");
    const topicCounts = countBy(records, "topic");
    const formatCounts = countBy(records, "content_format");
    const painCounts = countBy(records, "pain_point");
    const totalEngagement = records.reduce((sum, record) => sum + calculateEngagementScore(record), 0);
    const average = records.length ? Math.round(totalEngagement / records.length) : 0;

    dom.totalExamples.textContent = formatNumber(records.length);
    dom.platformsCovered.textContent = formatNumber(Object.keys(platformCounts).length);
    dom.topPlatform.textContent = formatLabel(getTopKey(platformCounts) || "暂无");
    dom.topTopic.textContent = formatLabel(getTopKey(topicCounts) || "暂无");
    dom.topFormat.textContent = formatLabel(getTopKey(formatCounts) || "暂无");
    dom.topPainPoint.textContent = formatLabel(getTopKey(painCounts) || "暂无");
    dom.avgEngagement.textContent = formatNumber(average);

    renderCountList(dom.platformCounts, platformCounts);
    renderCountList(dom.topicCounts, topicCounts);
    renderCountList(dom.formatCounts, formatCounts);
    renderCountList(dom.painPointCounts, painCounts);
    renderCountList(dom.sentimentCounts, countBy(records, "sentiment"));
    renderCountList(dom.riskLevelCounts, countBy(records, "risk_level"));
    renderCountList(dom.riskTypeCounts, countBy(records, "risk_type"));
    renderCountList(dom.urgencyCounts, countBy(records, "urgency"));
    renderCountList(dom.brandRelevanceCounts, countBy(records, "brand_relevance"));
    renderCountList(dom.mentionTypeCounts, countBy(records, "mention_type"));
    renderCountList(dom.competitorCounts, countBy(records.filter((record) => record.competitor_name), "competitor_name"));
    renderCountList(dom.opportunityCounts, countBy(records, "opportunity_type"));
  }

  function renderCountList(list, counts) {
    list.innerHTML = "";
    const entries = Object.entries(counts).filter(([key]) => key).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    if (!entries.length) {
      const empty = document.createElement("li");
      empty.innerHTML = '<span class="muted">暂无数据</span><b>0</b>';
      list.appendChild(empty);
      return;
    }
    entries.slice(0, 8).forEach(([label, count]) => {
      const item = document.createElement("li");
      item.innerHTML = "<span>" + escapeHtml(formatLabel(label)) + "</span><b>" + formatNumber(count) + "</b>";
      list.appendChild(item);
    });
  }

  function renderStatus(visibleCount) {
    const duplicateCount = countDuplicateUrls(records);
    const reviewCount = records.filter((record) => !record.url || !record.topic || record.sentiment === "unclear").length;
    const parts = [
      formatNumber(visibleCount) + " 条可见",
      formatNumber(records.length) + " 条已保存",
      formatNumber(reviewCount) + " 条待复核"
    ];
    if (duplicateCount) parts.push(formatNumber(duplicateCount) + " 条重复 URL");
    dom.statusBar.textContent = parts.join(" | ");
    dom.statusBar.classList.toggle("warning", duplicateCount > 0);
  }

  function renderCaseTable(filtered) {
    dom.recordsTableBody.innerHTML = "";
    if (!filtered.length) {
      const row = document.createElement("tr");
      row.className = "empty-row";
      row.innerHTML = '<td colspan="19">暂无匹配案例。</td>';
      dom.recordsTableBody.appendChild(row);
      return;
    }
    filtered.forEach(({ record, index }) => {
      const riskScore = calculateRiskScore(record);
      const matches = getKeywordMatches(record);
      const row = document.createElement("tr");
      row.innerHTML = [
        "<td>" + pill(record.platform || "Other") + "</td>",
        "<td>" + escapeHtml(record.source_or_account) + "</td>",
        '<td class="title-cell">' + escapeHtml(record.title_or_caption || "Untitled") + "</td>",
        "<td>" + escapeHtml(formatLabel(record.mention_type)) + "</td>",
        "<td>" + pill(record.sentiment || "unclear", record.sentiment) + "</td>",
        "<td>" + pill(record.risk_level || "none", record.risk_level) + "</td>",
        "<td><strong>" + formatNumber(riskScore) + "</strong></td>",
        "<td>" + escapeHtml(formatLabel(record.risk_type)) + "</td>",
        "<td>" + escapeHtml(formatLabel(record.urgency)) + "</td>",
        "<td>" + escapeHtml(formatLabel(record.brand_relevance)) + "</td>",
        "<td>" + escapeHtml(formatLabel(record.topic)) + "</td>",
        "<td>" + escapeHtml(formatLabel(record.pain_point)) + "</td>",
        "<td>" + escapeHtml(matches.groups.slice(0, 2).join("; ")) + "</td>",
        "<td>" + pill(getSuggestedPriority(record), getSuggestedPriority(record)) + "</td>",
        "<td>" + escapeHtml(record.competitor_name) + "</td>",
        "<td>" + escapeHtml(formatLabel(record.opportunity_type)) + "</td>",
        "<td><strong>" + formatNumber(calculateEngagementScore(record)) + "</strong></td>",
        '<td class="url-cell" title="' + escapeHtml(record.url) + '">' + escapeHtml(record.url) + "</td>",
        "<td>" + renderRowActions(index) + "</td>"
      ].join("");
      dom.recordsTableBody.appendChild(row);
    });
  }

  function renderRowActions(index) {
    return [
      '<div class="row-actions">',
      '<button class="button secondary" type="button" data-action="edit" data-index="' + index + '">编辑</button>',
      '<button class="button secondary" type="button" data-action="open" data-index="' + index + '">打开</button>',
      '<button class="button danger" type="button" data-action="delete" data-index="' + index + '">删除</button>',
      "</div>"
    ].join("");
  }

  function handleCaseAction(event) {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const index = Number(button.dataset.index);
    const record = records[index];
    if (!record) return;
    if (button.dataset.action === "edit") {
      fillCaseForm(record, index);
      return;
    }
    if (button.dataset.action === "open") {
      const url = parseUrl(record.url);
      if (url) window.open(url.href, "_blank", "noopener,noreferrer");
      return;
    }
    if (button.dataset.action === "delete") {
      if (!window.confirm("确定删除这条案例吗？")) return;
      records.splice(index, 1);
      if (editingIndex === index) resetCaseForm();
      else if (editingIndex !== null && index < editingIndex) editingIndex -= 1;
      persistCases();
      render();
      generateAllReports();
      showToast("案例已删除。");
    }
  }

  function calculateEngagementScore(record) {
    return toNumber(record.likes) + toNumber(record.comments) * 3 + toNumber(record.shares) * 5 + toNumber(record.saves) * 4;
  }

  function calculateRiskScore(record) {
    let score = 0;
    score += { none: 0, low: 10, medium: 25, high: 45, critical: 65 }[record.risk_level] || 0;
    score += { positive: 0, neutral: 0, unclear: 5, mixed: 10, negative: 20 }[record.sentiment] || 0;
    score += { monitor_only: 0, respond_when_needed: 10, prepare_response: 25, escalate: 40 }[record.urgency] || 0;
    score += { irrelevant: 0, competitor_only: 5, category_level: 5, indirect: 10, direct: 20 }[record.brand_relevance] || 0;
    if (["copyright", "privacy", "trust", "misinformation", "safety", "community_backlash"].includes(record.risk_type)) score += 20;
    if (["brand_mention", "user_complaint"].includes(record.mention_type)) score += 10;
    if (record.sentiment === "negative" && record.brand_relevance === "direct") score += 15;
    return Math.min(score, 100);
  }

  function getRiskScoreLabel(score) {
    if (score >= 80) return "critical";
    if (score >= 60) return "high";
    if (score >= 30) return "medium";
    if (score > 0) return "low";
    return "none";
  }

  function calculateSampleQualityScore(record) {
    const usefulFields = [
      "url", "platform", "title_or_caption", "topic", "content_format", "pain_point", "mention_type",
      "sentiment", "risk_level", "risk_type", "urgency", "brand_relevance", "why_it_works", "jujubit_takeaway"
    ];
    const filled = usefulFields.filter((field) => {
      const value = record[field];
      return value && !["unclear", "none"].includes(value);
    }).length;
    let score = Math.round((filled / usefulFields.length) * 80);
    if (calculateEngagementScore(record) > 0) score += 10;
    if (getKeywordMatches(record).groups.length) score += 10;
    return Math.min(score, 100);
  }

  function getSuggestedPriority(record) {
    const riskScore = calculateRiskScore(record);
    if (riskScore >= 60 || ["high", "critical"].includes(record.risk_level) || record.urgency === "escalate") return "high";
    if (riskScore >= 30 || record.urgency === "prepare_response" || calculateEngagementScore(record) >= 10000) return "medium";
    return "low";
  }

  function getFieldGaps(record) {
    const gaps = [];
    if (!record.title_or_caption) gaps.push("缺标题/文案");
    if (!record.topic) gaps.push("缺主题");
    if (!record.content_format) gaps.push("缺内容形式");
    if (!record.why_it_works) gaps.push("缺 why it works");
    if (!record.jujubit_takeaway) gaps.push("缺 Jujubit takeaway");
    if (record.sentiment === "unclear") gaps.push("情绪待判断");
    if (record.risk_level !== "none" && !record.recommended_response) gaps.push("风险样本缺回应建议");
    if (record.mention_type === "competitor_mention" && !record.competitor_name) gaps.push("竞品提及缺竞品名称");
    return gaps;
  }

  function getKeywordMatches(record) {
    const haystack = [
      record.title_or_caption,
      record.source_or_account,
      record.hook_text,
      record.cta_text,
      record.sentiment_reason,
      record.recommended_response,
      record.why_it_works,
      record.jujubit_takeaway,
      record.notes,
      record.competitor_name,
      record.content_angle,
      record.audience_reaction,
      record.demand_signal,
      record.trust_barrier,
      record.education_gap,
      record.suggested_content_angle
    ].join(" ").toLowerCase();
    const groups = [];
    const riskKeywords = [];
    keywords.forEach((group) => {
      const matchedTerms = splitKeywords(group.keywords).filter((term) => haystack.includes(term.toLowerCase()));
      if (!matchedTerms.length) return;
      groups.push(group.keyword_group_name);
      if (group.keyword_group_type === "risk_keywords") {
        riskKeywords.push(...matchedTerms);
      }
    });
    return {
      groups: Array.from(new Set(groups)),
      riskKeywords: Array.from(new Set(riskKeywords))
    };
  }

  function splitKeywords(value) {
    return String(value || "")
      .split(/[,，;；\n]/)
      .map((term) => term.trim())
      .filter(Boolean);
  }

  function computedValueForField(record, field) {
    const matches = getKeywordMatches(record);
    if (field === "engagement_score") return calculateEngagementScore(record);
    if (field === "risk_score") return calculateRiskScore(record);
    if (field === "risk_score_label") return getRiskScoreLabel(calculateRiskScore(record));
    if (field === "matched_keyword_groups") return matches.groups.join("; ");
    if (field === "matched_risk_keywords") return matches.riskKeywords.join("; ");
    if (field === "sample_quality_score") return calculateSampleQualityScore(record);
    if (field === "suggested_priority") return getSuggestedPriority(record);
    return "";
  }

  function sortByPriority(a, b) {
    const weights = { high: 3, medium: 2, low: 1 };
    return (weights[b.priority] || 0) - (weights[a.priority] || 0);
  }

  function toNumber(value) {
    const number = Number(String(value || "0").replace(/,/g, "").trim());
    return Number.isFinite(number) && number > 0 ? number : 0;
  }

  function countBy(items, field) {
    return items.reduce((acc, item) => {
      const key = item[field];
      if (key) acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});
  }

  function getTopKey(counts) {
    return Object.entries(counts).filter(([key]) => key).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] || "";
  }

  function countDuplicateUrls(items) {
    const seen = new Set();
    const duplicates = new Set();
    items.forEach((item) => {
      const url = normalizeUrl(item.url);
      if (!url) return;
      if (seen.has(url)) duplicates.add(url);
      seen.add(url);
    });
    return duplicates.size;
  }

  function importCasesCsv(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const result = csvToCases(String(reader.result || ""));
        records = records.concat(result.records);
        persistCases();
        render();
        generateAllReports();
        showToast("导入 " + result.records.length + " 条，跳过 " + result.skipped + " 条，发现重复 URL " + result.duplicates + " 条。");
      } catch (error) {
        showToast("CSV 导入失败：" + error.message);
      } finally {
        dom.csvFileInput.value = "";
      }
    };
    reader.readAsText(file);
  }

  function csvToCases(csvText) {
    const rows = parseCsv(csvText).filter((row) => row.some((cell) => String(cell).trim()));
    if (!rows.length) return { records: [], skipped: 0, duplicates: 0 };
    const headers = rows[0].map(cleanHeader);
    const headerIndex = {};
    headers.forEach((header, index) => { headerIndex[header] = index; });
    const seenUrls = new Set(records.map((record) => normalizeUrl(record.url)).filter(Boolean));
    const imported = [];
    let skipped = 0;
    let duplicates = 0;

    rows.slice(1).forEach((row) => {
      const raw = {};
      CASE_FIELDS.forEach((field) => {
        raw[field] = readCsvCell(row, headerIndex, field);
      });
      if (!raw.hook_type) raw.hook_type = readCsvCell(row, headerIndex, "hook");
      if (!raw.cta_type) raw.cta_type = readCsvCell(row, headerIndex, "cta");
      if (!raw.pain_point) raw.pain_point = readCsvCell(row, headerIndex, "user_pain_point");
      if (!raw.hook_text && raw.hook_type) raw.hook_text = raw.hook_type;
      if (!raw.cta_text && raw.cta_type) raw.cta_text = raw.cta_type;

      const normalized = normalizeCase(raw);
      if (!normalized.url) {
        skipped += 1;
        return;
      }
      if (!normalized.platform) normalized.platform = detectPlatform(normalized.url) || "Other";
      if (!normalized.collection_date) normalized.collection_date = getTodayString();
      const normalizedUrl = normalizeUrl(normalized.url);
      if (seenUrls.has(normalizedUrl)) duplicates += 1;
      seenUrls.add(normalizedUrl);
      imported.push(normalized);
    });
    return { records: imported, skipped, duplicates };
  }

  function readCsvCell(row, headerIndex, field) {
    const aliases = {
      source: "source_or_account",
      caption: "title_or_caption",
      title: "title_or_caption",
      format: "content_format",
      hook: "hook_type",
      cta: "cta_type",
      user_pain_point: "pain_point"
    };
    const candidates = [field];
    Object.entries(aliases).forEach(([alias, target]) => {
      if (target === field) candidates.push(alias);
    });
    for (const candidate of candidates) {
      const index = headerIndex[cleanHeader(candidate)];
      if (index !== undefined) return row[index] || "";
    }
    return "";
  }

  function parseCsv(text) {
    const rows = [];
    let row = [];
    let cell = "";
    let inQuotes = false;
    for (let index = 0; index < text.length; index += 1) {
      const char = text[index];
      const next = text[index + 1];
      if (char === '"' && inQuotes && next === '"') {
        cell += '"';
        index += 1;
      } else if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === "," && !inQuotes) {
        row.push(cell);
        cell = "";
      } else if ((char === "\n" || char === "\r") && !inQuotes) {
        if (char === "\r" && next === "\n") index += 1;
        row.push(cell);
        rows.push(row);
        row = [];
        cell = "";
      } else {
        cell += char;
      }
    }
    row.push(cell);
    rows.push(row);
    return rows;
  }

  function cleanHeader(header) {
    return String(header || "").replace(/^\uFEFF/, "").trim().toLowerCase();
  }

  function exportCasesCsv() {
    const rows = [CSV_FIELDS].concat(records.map((record) => CSV_FIELDS.map((field) => {
      if (COMPUTED_FIELDS.includes(field)) return computedValueForField(record, field);
      return record[field] || "";
    })));
    downloadText("jujubit_social_listening_cases_" + getTodayString() + ".csv", rowsToCsv(rows), "text/csv;charset=utf-8");
    showToast("案例 CSV 已导出。");
  }

  function rowsToCsv(rows) {
    return rows.map((row) => row.map(escapeCsvCell).join(",")).join("\n") + "\n";
  }

  function escapeCsvCell(value) {
    const text = String(value ?? "");
    return /[",\n\r]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
  }

  function clearAllCases() {
    if (!records.length) {
      showToast("暂无案例可清空。");
      return;
    }
    if (!window.confirm("确定清空当前浏览器里的所有案例吗？")) return;
    records = [];
    persistCases();
    resetCaseForm();
    render();
    generateAllReports();
    showToast("案例已清空。");
  }

  function saveKeyword(event) {
    event.preventDefault();
    const item = normalizeKeyword({
      keyword_group_name: dom.keyword_group_name.value,
      keyword_group_type: dom.keyword_group_type.value,
      keywords: dom.keywords.value,
      platforms_to_check: dom.platforms_to_check.value,
      search_notes: dom.search_notes.value,
      priority: dom.keyword_priority.value
    });
    if (!item.keyword_group_name) {
      showToast("请填写关键词组名称。");
      return;
    }
    if (keywordEditingIndex === null) keywords.push(item);
    else keywords[keywordEditingIndex] = item;
    persistKeywords();
    resetKeywordForm();
    renderKeywordTable();
    renderAutomationAssistant();
    generateAllReports();
    showToast("关键词组已保存。");
  }

  function resetKeywordForm() {
    keywordEditingIndex = null;
    dom.keywordForm.reset();
    dom.keywordEditingIndex.value = "";
    dom.keyword_priority.value = "medium";
    dom.saveKeywordBtn.textContent = "保存关键词组";
  }

  function renderKeywordTable() {
    dom.keywordTableBody.innerHTML = "";
    renderSearchKeywordOptions();
    if (!keywords.length) {
      dom.keywordTableBody.innerHTML = '<tr class="empty-row"><td colspan="7">暂无关键词组。</td></tr>';
      return;
    }
    keywords.forEach((item, index) => {
      const row = document.createElement("tr");
      row.innerHTML = [
        "<td>" + escapeHtml(item.keyword_group_name) + "</td>",
        "<td>" + escapeHtml(formatLabel(item.keyword_group_type)) + "</td>",
        "<td>" + escapeHtml(item.keywords) + "</td>",
        "<td>" + escapeHtml(item.platforms_to_check) + "</td>",
        "<td>" + escapeHtml(formatLabel(item.priority)) + "</td>",
        "<td>" + escapeHtml(item.search_notes) + "</td>",
        '<td><div class="row-actions"><button class="button secondary" data-keyword-action="edit" data-index="' + index + '" type="button">编辑</button><button class="button danger" data-keyword-action="delete" data-index="' + index + '" type="button">删除</button></div></td>'
      ].join("");
      dom.keywordTableBody.appendChild(row);
    });
  }

  function handleKeywordAction(event) {
    const button = event.target.closest("button[data-keyword-action]");
    if (!button) return;
    const index = Number(button.dataset.index);
    if (!keywords[index]) return;
    if (button.dataset.keywordAction === "edit") {
      keywordEditingIndex = index;
      const item = keywords[index];
      dom.keyword_group_name.value = item.keyword_group_name;
      dom.keyword_group_type.value = item.keyword_group_type;
      dom.keywords.value = item.keywords;
      dom.platforms_to_check.value = item.platforms_to_check;
      dom.search_notes.value = item.search_notes;
      dom.keyword_priority.value = item.priority;
      dom.keywordEditingIndex.value = String(index);
      dom.saveKeywordBtn.textContent = "更新关键词组";
      dom.keywordForm.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    if (button.dataset.keywordAction === "delete") {
      if (!window.confirm("确定删除这个关键词组吗？")) return;
      keywords.splice(index, 1);
      persistKeywords();
      resetKeywordForm();
      renderKeywordTable();
      renderAutomationAssistant();
      generateAllReports();
    }
  }

  function exportKeywordsCsv() {
    const rows = [KEYWORD_FIELDS].concat(keywords.map((item) => KEYWORD_FIELDS.map((field) => item[field] || "")));
    downloadText("jujubit_keyword_library_" + getTodayString() + ".csv", rowsToCsv(rows), "text/csv;charset=utf-8");
  }

  function exportKeywordsJson() {
    downloadText("jujubit_keyword_library_" + getTodayString() + ".json", JSON.stringify(keywords, null, 2), "application/json;charset=utf-8");
  }

  function saveTarget(event) {
    event.preventDefault();
    const item = normalizeTarget({
      target_type: dom.target_type.value,
      target_name: dom.target_name.value,
      target_keywords: dom.target_keywords.value,
      target_platforms: dom.target_platforms.value,
      tracking_purpose: dom.tracking_purpose.value,
      priority: dom.target_priority.value,
      status: dom.target_status.value,
      owner_notes: dom.owner_notes.value
    });
    if (!item.target_name) {
      showToast("请填写监听对象名称。");
      return;
    }
    if (targetEditingIndex === null) targets.push(item);
    else targets[targetEditingIndex] = item;
    persistTargets();
    resetTargetForm();
    renderTargetTable();
    renderAutomationAssistant();
    generateAllReports();
    showToast("监听对象已保存。");
  }

  function resetTargetForm() {
    targetEditingIndex = null;
    dom.targetForm.reset();
    dom.targetEditingIndex.value = "";
    dom.target_priority.value = "medium";
    dom.target_status.value = "active";
    dom.saveTargetBtn.textContent = "保存监听对象";
  }

  function renderTargetTable() {
    dom.targetTableBody.innerHTML = "";
    if (!targets.length) {
      dom.targetTableBody.innerHTML = '<tr class="empty-row"><td colspan="9">暂无监听对象。</td></tr>';
      return;
    }
    targets.forEach((item, index) => {
      const row = document.createElement("tr");
      row.innerHTML = [
        "<td>" + escapeHtml(formatLabel(item.target_type)) + "</td>",
        "<td>" + escapeHtml(item.target_name) + "</td>",
        "<td>" + escapeHtml(item.target_keywords) + "</td>",
        "<td>" + escapeHtml(item.target_platforms) + "</td>",
        "<td>" + escapeHtml(item.tracking_purpose) + "</td>",
        "<td>" + escapeHtml(formatLabel(item.priority)) + "</td>",
        "<td>" + escapeHtml(formatLabel(item.status)) + "</td>",
        "<td>" + escapeHtml(item.owner_notes) + "</td>",
        '<td><div class="row-actions"><button class="button secondary" data-target-action="edit" data-index="' + index + '" type="button">编辑</button><button class="button danger" data-target-action="delete" data-index="' + index + '" type="button">删除</button></div></td>'
      ].join("");
      dom.targetTableBody.appendChild(row);
    });
  }

  function handleTargetAction(event) {
    const button = event.target.closest("button[data-target-action]");
    if (!button) return;
    const index = Number(button.dataset.index);
    if (!targets[index]) return;
    if (button.dataset.targetAction === "edit") {
      targetEditingIndex = index;
      const item = targets[index];
      dom.target_type.value = item.target_type;
      dom.target_name.value = item.target_name;
      dom.target_keywords.value = item.target_keywords;
      dom.target_platforms.value = item.target_platforms;
      dom.tracking_purpose.value = item.tracking_purpose;
      dom.target_priority.value = item.priority;
      dom.target_status.value = item.status;
      dom.owner_notes.value = item.owner_notes;
      dom.targetEditingIndex.value = String(index);
      dom.saveTargetBtn.textContent = "更新监听对象";
      dom.targetForm.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    if (button.dataset.targetAction === "delete") {
      if (!window.confirm("确定删除这个监听对象吗？")) return;
      targets.splice(index, 1);
      persistTargets();
      resetTargetForm();
      renderTargetTable();
      renderAutomationAssistant();
      generateAllReports();
    }
  }

  function generateAllReports() {
    dom.weeklyReport.value = buildWeeklyReport();
    dom.opinionReport.value = buildOpinionReport();
    dom.contentPlanReport.value = buildContentPlanReport();
  }

  function buildWeeklyReport() {
    const platformCounts = countBy(records, "platform");
    const topicCounts = countBy(records, "topic");
    const painCounts = countBy(records, "pain_point");
    const formatCounts = countBy(records, "content_format");
    const riskCounts = countBy(records.filter((record) => record.risk_type !== "none"), "risk_type");
    const highValue = topCases(3).map((record) => "- " + (record.title_or_caption || record.url) + "（" + formatNumber(calculateEngagementScore(record)) + "）").join("\n") || "- 暂无";
    const highRiskCases = records
      .slice()
      .sort((a, b) => calculateRiskScore(b) - calculateRiskScore(a))
      .slice(0, 3)
      .map((record) => "- " + (record.title_or_caption || record.url) + "（风险分 " + calculateRiskScore(record) + "，" + formatLabel(getSuggestedPriority(record)) + "）")
      .join("\n") || "- 暂无";
    const keywordGroupCounts = {};
    records.forEach((record) => {
      getKeywordMatches(record).groups.forEach((group) => {
        keywordGroupCounts[group] = (keywordGroupCounts[group] || 0) + 1;
      });
    });
    const competitorNames = topEntries(countBy(records.filter((record) => record.competitor_name), "competitor_name"), 3).map(([name]) => "- " + name).join("\n") || "- 暂无";
    return [
      "# Jujubit 社媒监听周报",
      "## 1. 本周采样范围",
      "- 样本数量：" + records.length,
      "- 覆盖平台：" + Object.keys(platformCounts).join("、") || "暂无",
      "- 主要关键词/主题：" + topEntries(topicCounts, 3).map(([key]) => formatLabel(key)).join("、"),
      "- 研究目标：" + (dom.briefGoal.value.trim() || "待补充"),
      "## 2. 核心发现",
      "- 发现 1：最高频主题为 " + formatLabel(getTopKey(topicCounts) || "暂无") + "。",
      "- 发现 2：最高频内容形式为 " + formatLabel(getTopKey(formatCounts) || "暂无") + "。",
      "- 发现 3：主要舆情情绪为 " + formatLabel(getTopKey(countBy(records, "sentiment")) || "暂无") + "。",
      "## 3. 高频用户痛点",
      formatTopBullets(painCounts, "痛点"),
      "## 4. 内容表现观察",
      "- 高表现内容形式：" + formatLabel(getTopKey(formatCounts) || "暂无"),
      "- 高潜力主题：" + formatLabel(getTopKey(topicCounts) || "暂无"),
      "- 高价值案例：",
      highValue,
      "## 5. 舆情与风险",
      "- 负面情绪：" + records.filter((record) => record.sentiment === "negative").length,
      "- 主要风险类型：" + formatLabel(getTopKey(riskCounts) || "暂无"),
      "- 需要关注的样本：" + records.filter((record) => ["high", "critical"].includes(record.risk_level)).length,
      "- 自动风险优先队列：",
      highRiskCases,
      "## 6. 竞品观察",
      "- 竞品动态：",
      competitorNames,
      "- 竞品强项：" + joinUnique(records.map((record) => record.competitor_strength).filter(Boolean), 3),
      "- Jujubit 可切入点：" + joinUnique(records.map((record) => record.jujubit_counter_angle).filter(Boolean), 3),
      "## 7. 下周建议",
      "- 关键词命中方向：" + (topEntries(keywordGroupCounts, 3).map(([group]) => group).join("、") || "待补充"),
      "- 内容测试建议：" + joinUnique(records.map((record) => record.suggested_content_angle).filter(Boolean), 3),
      "- 重点观察对象：" + (targets.filter((target) => target.status === "active").slice(0, 3).map((target) => target.target_name).join("、") || "待补充"),
      "- 需要补充采样的问题：" + (dom.briefQuestions.value.trim() || "待补充")
    ].join("\n");
  }

  function buildOpinionReport() {
    const sentimentCounts = countBy(records, "sentiment");
    const riskLevelCounts = countBy(records, "risk_level");
    const riskTypeCounts = countBy(records.filter((record) => record.risk_type !== "none"), "risk_type");
    const responseNeeded = records
      .filter((record) => ["prepare_response", "escalate"].includes(record.urgency) || calculateRiskScore(record) >= 60)
      .sort((a, b) => calculateRiskScore(b) - calculateRiskScore(a))
      .slice(0, 5);
    const responseLines = responseNeeded.map((record) => "- 样本：" + (record.title_or_caption || record.url) + "\n  - 风险分：" + calculateRiskScore(record) + "\n  - 原因：" + (record.sentiment_reason || formatLabel(record.risk_type)) + "\n  - 建议动作：" + (record.recommended_response || formatLabel(record.urgency))).join("\n") || "- 暂无";
    return [
      "# Jujubit 舆情简报",
      "## 1. 舆情总览",
      "- 正向样本：" + (sentimentCounts.positive || 0),
      "- 中性样本：" + (sentimentCounts.neutral || 0),
      "- 负向样本：" + (sentimentCounts.negative || 0),
      "- 混合样本：" + (sentimentCounts.mixed || 0),
      "## 2. 风险等级",
      "- 高风险：" + ((riskLevelCounts.high || 0) + (riskLevelCounts.critical || 0)),
      "- 中风险：" + (riskLevelCounts.medium || 0),
      "- 低风险：" + (riskLevelCounts.low || 0),
      "## 3. 主要风险类型",
      formatTopBullets(riskTypeCounts, "风险类型"),
      "## 4. 需要回应/升级的样本",
      responseLines,
      "## 5. 建议回应方向",
      "- 回应方向 1：" + joinUnique(records.map((record) => record.recommended_response).filter(Boolean), 1),
      "- 回应方向 2：优先解释价格、材料、交付周期和版权边界。",
      "- 回应方向 3：用真实输出案例降低信任门槛。",
      "## 6. 半自动化判断",
      "- 最高风险分：" + records.reduce((max, record) => Math.max(max, calculateRiskScore(record)), 0),
      "- 高优先级样本：" + records.filter((record) => getSuggestedPriority(record) === "high").length,
      "- 命中风险关键词样本：" + records.filter((record) => getKeywordMatches(record).riskKeywords.length).length
    ].join("\n");
  }

  function buildContentPlanReport() {
    const opportunities = topEntries(countBy(records, "opportunity_type"), 3).map(([key]) => formatLabel(key));
    const candidateCases = records
      .slice()
      .sort((a, b) => calculateSampleQualityScore(b) - calculateSampleQualityScore(a) || calculateEngagementScore(b) - calculateEngagementScore(a))
      .slice(0, 6);
    const tableRows = candidateCases.map((record) => [
      record.suggested_content_angle || record.jujubit_takeaway || record.title_or_caption || "待定义",
      record.platform || "待定",
      formatLabel(record.content_format) || "待定",
      record.demand_signal || formatLabel(record.pain_point) || "待补充",
      record.recommended_response || record.jujubit_takeaway || "制作输入到输出的案例内容",
      "质量分 " + calculateSampleQualityScore(record) + " / 互动分 " + calculateEngagementScore(record)
    ]);
    return [
      "# Jujubit 内容测试计划",
      "## 1. 推荐测试方向",
      "- 方向 1：" + (opportunities[0] || "Before/after transformation"),
      "- 方向 2：" + (opportunities[1] || "Trust-building output proof"),
      "- 方向 3：" + (opportunities[2] || "Beginner-friendly education"),
      "## 2. 推荐内容选题",
      "| 选题 | 平台 | 内容形式 | 用户洞察 | 执行建议 | 成功指标 |",
      "|---|---|---|---|---|---|",
      tableRows.map((row) => "| " + row.map((cell) => String(cell).replace(/\|/g, "/")).join(" | ") + " |").join("\n") || "| 待补充 | 待定 | 待定 | 待补充 | 待补充 | 待补充 |",
      "## 3. 优先级",
      "- High：" + joinUnique(records.filter((record) => record.opportunity_type === "risk_response" || record.risk_level === "high").map((record) => record.suggested_content_angle || record.title_or_caption).filter(Boolean), 2),
      "- Medium：" + joinUnique(records.filter((record) => record.opportunity_type === "demand_signal" || record.opportunity_type === "education_gap").map((record) => record.suggested_content_angle || record.title_or_caption).filter(Boolean), 2),
      "- Low：补充更多平台样本后再定。",
      "## 4. 需要继续验证的问题",
      "- 问题 1：" + (dom.briefQuestions.value.trim() || "用户最担心价格、还原度还是交付周期？"),
      "- 问题 2：哪些平台更适合 Jujubit 的前后对比内容？",
      "- 问题 3：竞品弱项是否可以转化成 Jujubit 的内容切入点？"
    ].join("\n");
  }

  function topCases(limit) {
    return records.slice().sort((a, b) => calculateEngagementScore(b) - calculateEngagementScore(a)).slice(0, limit);
  }

  function topEntries(counts, limit) {
    return Object.entries(counts).filter(([key]) => key).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, limit);
  }

  function formatTopBullets(counts, label) {
    const entries = topEntries(counts, 3);
    if (!entries.length) return "- " + label + " 1：暂无\n- " + label + " 2：暂无\n- " + label + " 3：暂无";
    return entries.map(([key, count], index) => "- " + label + " " + (index + 1) + "：" + formatLabel(key) + "（" + count + "）").join("\n");
  }

  function joinUnique(values, limit) {
    const unique = Array.from(new Set(values.map((value) => String(value).trim()).filter(Boolean))).slice(0, limit);
    return unique.length ? unique.join("；") : "待补充";
  }

  function copyTextArea(id) {
    const textarea = document.getElementById(id);
    textarea.focus();
    textarea.select();
    const text = textarea.value;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast("Markdown 已复制。")).catch(() => fallbackCopy());
    } else {
      fallbackCopy();
    }
    function fallbackCopy() {
      document.execCommand("copy");
      showToast("Markdown 已复制。");
    }
  }

  function downloadText(filename, content, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function pill(text, tone) {
    const className = tone ? "pill tone-" + tone : "pill";
    return '<span class="' + escapeHtml(className) + '">' + escapeHtml(formatLabel(text)) + "</span>";
  }

  function getTodayString() {
    const date = new Date();
    return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0");
  }

  function formatNumber(value) {
    const number = Number(value);
    return Number.isFinite(number) ? new Intl.NumberFormat("en-US").format(number) : "0";
  }

  function formatLabel(value) {
    if (!value) return "";
    const special = { ai: "AI", cta: "CTA", dnd: "DND", ugc: "UGC", url: "URL", api: "API" };
    return String(value).replace(/_/g, " ").split(" ").filter(Boolean).map((word) => special[word.toLowerCase()] || word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
  }

  function escapeHtml(value) {
    return String(value || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function showToast(message) {
    window.clearTimeout(toastTimer);
    dom.toast.textContent = message;
    dom.toast.classList.add("show");
    toastTimer = window.setTimeout(() => dom.toast.classList.remove("show"), 3000);
  }
})();
