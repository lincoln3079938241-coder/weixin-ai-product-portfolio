(function () {
  "use strict";
  const {scenarios, evaluateTrip, confirmTrip} = globalThis.DriveMateCore;
  const lang = document.documentElement.lang === "en" ? "en" : "zh";
  const labels = {
    zh: {
      sources: {route:"路线", vehicle:"车辆", charging:"充电站", calendar:"日程"},
      statuses: {ok:"可用", alert:"异常", stale:"已过期", timeout:"超时", conflict:"冲突", missing:"缺失"},
      details: {
        route_ready:"路线工具返回候选路线", vehicle_ready:"车辆工具返回正常状态", charging_ready:"充电工具返回候选站点",
        calendar_ready:"日程工具返回可用时间", vehicle_alert:"车辆工具报告需要核验的异常", charging_timeout:"充电工具未在截止时间前返回",
        calendar_conflict:"到达窗口与已有日程重叠",
      },
      states: {
        awaiting_confirmation:"待确认 · 四项模拟回执均可用", confirmed:"模拟确认完成",
        review:"待核验 · 处理未解决的回执后才能确认", blocked:"已拦截 · 车辆异常优先处理",
      },
      time: (age) => `${age} 分钟前`,
      unknown: "没有可用的回执",
    },
    en: {
      sources: {route:"Route", vehicle:"Vehicle", charging:"Charging", calendar:"Calendar"},
      statuses: {ok:"Available", alert:"Alert", stale:"Stale", timeout:"Timeout", conflict:"Conflict", missing:"Missing"},
      details: {
        route_ready:"Route tool returned a candidate", vehicle_ready:"Vehicle tool returned a nominal status",
        charging_ready:"Charging tool returned candidate stations", calendar_ready:"Calendar tool returned availability",
        vehicle_alert:"Vehicle tool reported an alert requiring review", charging_timeout:"Charging tool missed its deadline",
        calendar_conflict:"Arrival window overlaps an existing calendar entry",
      },
      states: {
        awaiting_confirmation:"Ready for confirmation · all four inputs are available", confirmed:"Simulation confirmed",
        review:"Review required · resolve the listed tool responses", blocked:"Blocked · review the vehicle alert first",
      },
      time: (age) => `${age} min ago`,
      unknown: "No usable response",
    },
  }[lang];

  const select = document.getElementById("trip-scenario");
  const confirmButton = document.getElementById("trip-confirm");
  const output = document.getElementById("trip-evidence");
  const state = document.getElementById("trip-state");
  let decision = evaluateTrip(scenarios[select.value]);

  function render() {
    state.dataset.state = decision.state;
    state.textContent = labels.states[decision.state];
    confirmButton.disabled = decision.state !== "awaiting_confirmation";
    output.replaceChildren(...decision.evidence.map((result) => {
      const row = document.createElement("tr");
      const tool = document.createElement("th");
      tool.scope = "row";
      tool.textContent = labels.sources[result.source];
      const status = document.createElement("td");
      const badge = document.createElement("span");
      badge.className = "tool-state";
      badge.dataset.status = result.status;
      badge.textContent = labels.statuses[result.status];
      status.append(badge);
      const evidence = document.createElement("td");
      const detail = labels.details[result.detail] ?? labels.unknown;
      evidence.textContent = Number.isFinite(result.age) ? `${detail} · ${labels.time(result.age)}` : detail;
      row.append(tool, status, evidence);
      return row;
    }));
  }

  select.addEventListener("change", () => {
    decision = evaluateTrip(scenarios[select.value]);
    render();
  });
  confirmButton.addEventListener("click", () => {
    decision = confirmTrip(decision);
    render();
  });
  render();
})();
