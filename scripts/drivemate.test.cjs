const assert = require("node:assert/strict");
const test = require("node:test");
const {scenarios, evaluateTrip, confirmTrip, freshnessLimitMinutes} = require("../scripts/drivemate-core.js");

test("fresh and complete inputs require explicit confirmation", () => {
  const pending = evaluateTrip(scenarios.nominal);
  assert.equal(pending.state, "awaiting_confirmation");
  assert.equal(pending.evidence.length, 4);
  const confirmed = confirmTrip(pending);
  assert.equal(confirmed.state, "confirmed");
  assert.equal(pending.state, "awaiting_confirmation");
  assert.equal(confirmTrip(confirmed), confirmed);
});

test("stale telemetry is visible and prevents confirmation", () => {
  const result = evaluateTrip(scenarios.stale_vehicle);
  assert.equal(result.state, "review");
  assert.deepEqual(result.unresolved.map(({source, status}) => [source, status]), [["vehicle", "stale"]]);
  assert.equal(confirmTrip(result), result);
});

test("a fresh alert blocks even when another tool timed out", () => {
  const result = evaluateTrip({...scenarios.vehicle_alert, charging: scenarios.charging_timeout.charging});
  assert.equal(result.state, "blocked");
  assert.deepEqual(result.unresolved.map(({status}) => status), ["alert", "timeout"]);
  assert.equal(confirmTrip(result), result);
});

test("tool timeouts and contradictory schedules stay visible", () => {
  for (const [fixture, status] of [["charging_timeout", "timeout"], ["calendar_conflict", "conflict"]]) {
    const result = evaluateTrip(scenarios[fixture]);
    assert.equal(result.state, "review");
    assert.equal(result.unresolved[0].status, status);
  }
});

test("missing observations and invalid timestamps fail closed", () => {
  const result = evaluateTrip({
    ...scenarios.nominal, vehicle: undefined, route: {status: "ok", age: -1},
  });
  assert.equal(result.state, "review");
  assert.deepEqual(result.unresolved.map(({status}) => status), ["missing", "missing"]);
});

test("freshness boundary is inclusive", () => {
  const route = {...scenarios.nominal.route, age: freshnessLimitMinutes};
  assert.equal(evaluateTrip({...scenarios.nominal, route}).state, "awaiting_confirmation");
  assert.equal(evaluateTrip({...scenarios.nominal, route: {...route, age: route.age + 1}}).state, "review");
});
