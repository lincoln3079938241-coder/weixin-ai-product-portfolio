(function () {
  "use strict";
  const {scenarios, evaluateTrip, confirmTrip, freshnessLimitMinutes} = globalThis.DriveMateCore;
  const lang = document.documentElement.lang === "en" ? "en" : "zh";
  const labels = {
    zh: {
      sources: {route:"路线", vehicle:"车辆", charging:"充电站", calendar:"日程"},
      statuses: {ok:"可用", alert:"有效异常", stale:"已过期", timeout:"超时", conflict:"冲突", missing:"缺失"},
      details: {
        route_ready:"返回候选路线", vehicle_ready:"报告状态正常", charging_ready:"返回候选充电站",
        calendar_ready:"返回可用时间", vehicle_alert:"报告车辆异常", charging_timeout:"在截止时间内未返回",
        calendar_conflict:"到达窗口与已有日程重叠",
      },
      outcomes: {
        awaiting_confirmation:"可确认", confirmed:"模拟确认完成", review:"待核验", blocked:"已拦截",
      },
      reasons: {
        awaiting_confirmation:"四项模拟回执均可用。可以执行模拟确认。",
        confirmed:"本次模拟已标记为确认。",
        blocked:"车辆报告了有效异常。请先核实异常。",
        timeout:"充电工具在截止时间内未返回。请重新获取回执。",
        conflict:"到达窗口与已有日程重叠。请先核对日程。",
        review:"请先核对未通过校验的回执。",
      },
      stale: (source, age, limit) => source + "回执更新于 " + age + " 分钟前，超过 " + limit + " 分钟有效期。请重新获取" + source + "状态。",
      time: (age) => age + " 分钟前",
      unknown: "没有可用的回执",
    },
    en: {
      sources: {route:"Route", vehicle:"Vehicle", charging:"Charging", calendar:"Calendar"},
      statuses: {ok:"Available", alert:"Fresh alert", stale:"Stale", timeout:"Timeout", conflict:"Conflict", missing:"Missing"},
      details: {
        route_ready:"Returned a route candidate", vehicle_ready:"Reported nominal status",
        charging_ready:"Returned candidate stations", calendar_ready:"Returned availability",
        vehicle_alert:"Reported a vehicle alert", charging_timeout:"No response before the deadline",
        calendar_conflict:"Arrival window overlaps an existing calendar entry",
      },
      outcomes: {
        awaiting_confirmation:"Ready for confirmation", confirmed:"Simulation confirmed",
        review:"Review required", blocked:"Blocked",
      },
      reasons: {
        awaiting_confirmation:"All four simulated inputs are available. You can confirm the simulation.",
        confirmed:"This simulation is marked as confirmed.",
        blocked:"The vehicle tool reported a fresh alert. Review the alert before proceeding.",
        timeout:"The charging tool missed its deadline. Request a new response.",
        conflict:"The arrival window overlaps an existing entry. Review the schedule.",
        review:"Review the tool responses that did not pass the checks.",
      },
      stale: (source, age, limit) => "The " + source.toLowerCase() + " response is " + age + " minutes old, exceeding the " + limit + "-minute limit. Refresh the " + source.toLowerCase() + " status.",
      time: (age) => age + " min ago",
      unknown: "No usable response",
    },
  }[lang];

  const picker = document.getElementById("trip-scenarios");
  const confirmButton = document.getElementById("trip-confirm");
  const evidence = document.getElementById("trip-evidence");
  const state = document.getElementById("trip-state");
  const outcome = document.getElementById("trip-outcome");
  const reason = document.getElementById("trip-reason");
  let decision = evaluateTrip(scenarios[picker.querySelector(":checked").value]);

  function describeDecision() {
    if (decision.state !== "review") return labels.reasons[decision.state];
    const [first] = decision.unresolved;
    if (first.status === "stale") {
      return labels.stale(labels.sources[first.source], first.age, freshnessLimitMinutes);
    }
    return labels.reasons[first.status] ?? labels.reasons.review;
  }

  function render() {
    state.dataset.state = decision.state;
    outcome.textContent = labels.outcomes[decision.state];
    reason.textContent = describeDecision();
    confirmButton.disabled = decision.state !== "awaiting_confirmation";

    evidence.replaceChildren(...decision.evidence.map((result) => {
      const row = document.createElement("tr");
      const tool = document.createElement("th");
      tool.scope = "row";
      tool.textContent = labels.sources[result.source];

      const response = document.createElement("td");
      const detail = labels.details[result.detail] ?? labels.unknown;
      response.textContent = Number.isFinite(result.age) ? detail + " · " + labels.time(result.age) : detail;

      const assessment = document.createElement("td");
      const badge = document.createElement("span");
      badge.className = "tool-state";
      badge.dataset.status = result.status;
      badge.textContent = labels.statuses[result.status];
      assessment.append(badge);
      row.append(tool, response, assessment);
      return row;
    }));
  }

  picker.addEventListener("change", (event) => {
    decision = evaluateTrip(scenarios[event.target.value]);
    render();
  });
  confirmButton.addEventListener("click", () => {
    decision = confirmTrip(decision);
    render();
  });
  render();
  picker.disabled = false;
})();
