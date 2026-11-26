(function () {
  "use strict";

  const sources = ["route", "vehicle", "charging", "calendar"];
  const freshnessLimitMinutes = 15;
  const nominal = {
    route: {status: "ok", age: 3, detail: "route_ready"},
    vehicle: {status: "ok", age: 2, detail: "vehicle_ready"},
    charging: {status: "ok", age: 4, detail: "charging_ready"},
    calendar: {status: "ok", age: 1, detail: "calendar_ready"},
  };

  const scenarios = {
    nominal,
    stale_vehicle: {...nominal, vehicle: {status: "ok", age: 24, detail: "vehicle_ready"}},
    vehicle_alert: {...nominal, vehicle: {status: "alert", age: 2, detail: "vehicle_alert"}},
    charging_timeout: {...nominal, charging: {status: "timeout", detail: "charging_timeout"}},
    calendar_conflict: {...nominal, calendar: {status: "conflict", age: 1, detail: "calendar_conflict"}},
  };

  function evaluateTrip(toolResults) {
    const evidence = sources.map((source) => {
      const result = toolResults[source];
      if (!result) return {source, status: "missing"};
      if (result.status === "timeout") return {...result, source};
      if (!Number.isFinite(result.age) || result.age < 0) return {...result, source, status: "missing"};
      if (result.age > freshnessLimitMinutes) return {...result, source, status: "stale"};
      return {...result, source};
    });

    const alerts = evidence.filter((result) => result.status === "alert");
    const unresolved = evidence.filter((result) => result.status !== "ok");
    if (alerts.length) return {state: "blocked", evidence, unresolved};
    if (unresolved.length) return {state: "review", evidence, unresolved};
    return {state: "awaiting_confirmation", evidence, unresolved};
  }

  function confirmTrip(decision) {
    if (decision.state !== "awaiting_confirmation") return decision;
    return {...decision, state: "confirmed"};
  }

  const core = {scenarios, evaluateTrip, confirmTrip, freshnessLimitMinutes};
  if (typeof module !== "undefined" && module.exports) module.exports = core;
  else globalThis.DriveMateCore = core;
})();
