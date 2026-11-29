(function () {
  "use strict";

  const panel = document.getElementById("radar-sample-panel");
  const snapshot = globalThis.RadarSample;
  if (!panel || !snapshot) return;

  const english = document.documentElement.lang === "en";
  const englishValues = {
    上海: "Shanghai", 苏州: "Suzhou", 无锡: "Wuxi",
    数据分析: "Data analysis", 商业分析: "Business analysis",
    供应链分析: "Supply chain analysis", 策略分析: "Strategy analysis", 产品运营: "Product operations",
    "数据分析岗（脱敏示例）": "Data analyst", "数据分析（脱敏示例）": "Data analysis",
    "经营分析岗（脱敏示例）": "Business analyst",
    "供应链计划岗（脱敏示例）": "Supply chain planner", "策略分析岗（脱敏示例）": "Strategy analyst",
    "产品运营岗（脱敏示例）": "Product operations specialist", "数据治理岗（脱敏示例）": "Data governance specialist",
    "业务分析岗（脱敏示例）": "Operations analyst", "供应链运营岗（脱敏示例）": "Supply chain operations specialist",
    "用户研究岗（脱敏示例）": "User researcher",
    招聘中: "Open", 待开放: "Pending", 已截止: "Closed",
    上海学生就业创业服务网: "Shanghai Student Employment Service",
    苏州人才网: "Suzhou Talent Network",
    无锡市人力资源和社会保障局: "Wuxi Human Resources and Social Security Bureau",
  };

  const words = english ? {
    fieldNames: {record_id: "Sample ID", job_title: "Source title", source_name: "Source", status: "Sample status", deadline: "Deadline",
      district: "District", major_restriction: "Major requirement"},
    missing: "Unspecified",
    count: (shown, total) => shown + " of " + total + " samples",
    review: (id, count) => "Review group " + id + " · " + count + " sources",
    matchRules: {exact_title: "Matching title", title_variant: "Supported title variant"},
    conflicts: "Disagreements",
    noConflicts: "All populated fields under review agree.",
    noResults: "No samples match these filters.",
    noReviews: "The current results have no cross-source candidates.",
  } : {
    fieldNames: {record_id: "样例 ID", job_title: "原始标题", source_name: "来源", status: "样例状态", deadline: "截止日期",
      district: "区域", major_restriction: "专业限制"},
    missing: "未标注",
    count: (shown, total) => "显示 " + shown + " / " + total + " 条样例",
    review: (id, count) => "候选组 " + id + " · " + count + " 个来源",
    matchRules: {exact_title: "标题一致", title_variant: "标题变体"},
    conflicts: "冲突字段",
    noConflicts: "参与复核的非空字段一致。",
    noResults: "没有符合筛选条件的样例。",
    noReviews: "当前结果中没有跨来源候选。",
  };

  const recordsById = new Map(snapshot.records.map((record) => [record.record_id, record]));
  const reviewed = new Set(snapshot.groups.flatMap((group) => group.recordIds));
  const form = panel.querySelector("form");
  const keyword = panel.querySelector("#radar-sample-keyword");
  const city = panel.querySelector("#radar-sample-city");
  const reviewOnly = panel.querySelector("#radar-sample-review-only");
  const resultCount = panel.querySelector("[data-radar-count]");
  const table = panel.querySelector("[data-radar-results]");
  const resultsSection = panel.querySelector("[data-radar-results-wrapper]");
  const empty = panel.querySelector("[data-radar-empty]");
  const reviews = panel.querySelector("[data-radar-reviews]");

  function localized(value) {
    if (!value) return words.missing;
    if (!english) return value;
    const company = value.match(/^示例企业([A-Z])$/);
    if (company) return "Example company " + company[1];
    return englishValues[value] ?? value;
  }

  function element(tag, text, cls) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  }

  function sourceLink(record) {
    if (!record.source_url) return element("span", words.missing);
    const url = new URL(record.source_url, document.baseURI);
    if (url.protocol !== "https:" && url.protocol !== "http:") {
      return element("span", localized(record.source_name));
    }
    const link = element("a", localized(record.source_name), "text-link");
    link.href = url.href;
    return link;
  }

  function deadlineNode(record) {
    if (!record.deadline) return element("span", words.missing);
    const deadline = element("time", record.deadline);
    deadline.dateTime = record.deadline;
    return deadline;
  }

  function resultRow(record) {
    const row = element("tr");
    const job = element("th", localized(record.job_title));
    job.scope = "row";
    job.append(element("small", record.record_id + " · " + localized(record.company_name)));
    const place = element("td", localized(record.city));
    const provenance = element("td");
    provenance.append(sourceLink(record));
    const deadline = element("td");
    deadline.append(deadlineNode(record), element("br"), element("span", localized(record.status), "tool-state"));
    row.append(job, place, provenance, deadline);
    return row;
  }

  function reviewGroup(group, openGroups) {
    const details = element("details", undefined, "radar-sample-review");
    details.dataset.groupId = group.id;
    details.open = openGroups.has(String(group.id));
    const conflictText = group.conflicts.map((field) => words.fieldNames[field]).join(english ? ", " : "、");
    const summary = [
      words.review(group.id, group.recordIds.length),
      words.matchRules[group.rule],
      conflictText,
    ].filter(Boolean).join(" · ");
    details.append(element("summary", summary));
    details.append(element("p", conflictText ? words.conflicts + " · " + conflictText : words.noConflicts));
    const cards = element("div", undefined, "radar-sample-review-cards");
    const fields = new Set(["record_id", "job_title", "source_name", "deadline", "status", ...group.conflicts]);
    for (const id of group.recordIds) {
      const record = recordsById.get(id);
      const card = element("dl");
      for (const field of fields) {
        const value = element("dd");
        if (field === "source_name") value.append(sourceLink(record));
        else if (field === "deadline") value.append(deadlineNode(record));
        else if (field === "job_title") {
          if (english) {
            value.append(element("span", localized(record[field])), element("br"));
            const original = element("span", record[field]);
            original.lang = "zh-CN";
            value.append(original);
          } else {
            value.textContent = record[field];
          }
        } else value.textContent = localized(record[field]);
        card.append(element("dt", words.fieldNames[field]), value);
      }
      cards.append(card);
    }
    details.append(cards);
    return details;
  }

  function render() {
    const normalize = (value) => value.normalize("NFKC").toLocaleLowerCase();
    const query = normalize(keyword.value.trim());
    const matches = snapshot.records.filter((record) => {
      if (city.value && record.city !== city.value) return false;
      if (reviewOnly.checked && !reviewed.has(record.record_id)) return false;
      const fields = [record.record_id, record.company_name, record.job_title, record.job_direction];
      return fields.some((value) => normalize(value).includes(query) || normalize(localized(value)).includes(query));
    });
    const matchingIds = new Set(matches.map((record) => record.record_id));
    // A filter can match one member, but a comparison always keeps the whole group.
    const groups = snapshot.groups.filter((group) => group.recordIds.some((id) => matchingIds.has(id)));
    const openGroups = new Set([...reviews.querySelectorAll("details[open]")].map((details) => details.dataset.groupId));
    resultCount.textContent = words.count(matches.length, snapshot.records.length);
    resultsSection.hidden = !matches.length;
    empty.hidden = Boolean(matches.length);
    empty.textContent = words.noResults;
    table.replaceChildren(...matches.map(resultRow));
    reviews.replaceChildren(...(groups.length
      ? groups.map((group) => reviewGroup(group, openGroups))
      : [element("p", words.noReviews, "radar-sample-summary")]));
  }

  for (const value of new Set(snapshot.records.map((record) => record.city).filter(Boolean))) {
    const option = element("option", localized(value));
    option.value = value;
    city.append(option);
  }

  form.addEventListener("submit", (event) => event.preventDefault());
  keyword.addEventListener("input", render);
  city.addEventListener("change", render);
  reviewOnly.addEventListener("change", render);
  const requestedSample = new URLSearchParams(window.location.search).get("sample");
  const openSampleReview = reviewed.has(requestedSample);
  if (openSampleReview) keyword.value = requestedSample;
  render();
  if (openSampleReview) {
    for (const details of reviews.querySelectorAll("details")) details.open = true;
  }
  panel.hidden = false;
})();

