// Tests for Scripts/SoundCloud/soundcloud.js and soundcloud-upsells.js with synthetic responses.
// Run with: node tests/SoundCloud/test.js
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");

const read = (name) => fs.readFileSync(path.join(__dirname, "..", "..", "Scripts", "SoundCloud", name), "utf8");
const CONFIGURATION = read("soundcloud.js");
const UPSELLS = read("soundcloud-upsells.js");

function run(script, url, body, { status = 200, argument } = {}) {
  const results = [];
  const logs = [];
  vm.runInNewContext(script, {
    $request: { url },
    $response: { status, headers: {}, body },
    $argument: argument,
    $done: (value) => { results.push(value); },
    console: { log: (...a) => logs.push(a.join(" ")) },
  });
  assert.strictEqual(results.length, 1, "$done() must be called exactly once");
  return { out: results[0].body === undefined ? null : JSON.parse(results[0].body), logs };
}
const configuration = (body, options) =>
  run(CONFIGURATION, "https://api-mobile.soundcloud.com/configuration/ios", typeof body === "string" || body === undefined ? body : JSON.stringify(body), options);
const graphql = (body) =>
  run(UPSELLS, "https://graph.soundcloud.com/graphql", typeof body === "string" || body === undefined ? body : JSON.stringify(body));

const free = () => ({
  plan: { id: "free", plan_id: "free", upsells: ["x"] },
  features: [
    { name: "offline_sync", enabled: false, plans: ["mid_tier"] },
    { name: "ads_krux", enabled: true, plans: [] },
    { name: "ads_fixture", enabled: true, plans: [] },
    { name: "fixture_ad", enabled: true, plans: [] },
    { name: "fixture_new", enabled: true, plans: ["free"] },
    { name: "address_book", enabled: false, plans: [] },
  ],
  upsells: { tab: { title: "Upgrade" } },
  device: { id: "fixture" },
});
const byName = (out) => Object.fromEntries(out.features.map((f) => [f.name, f]));

let passed = 0;
function test(name, fn) { fn(); passed++; console.log("ok - " + name); }

test("the plan and the known flags are unlocked, the other fields are kept", () => {
  const { out } = configuration(free());
  assert.strictEqual(out.plan.plan_id, "go-plus");
  assert.strictEqual(byName(out).offline_sync.enabled, true);
  assert.strictEqual(byName(out).no_audio_ads.enabled, true);
  assert.strictEqual(byName(out).ads_krux.enabled, false);
  assert.deepStrictEqual(out.device, { id: "fixture" });
});

test("unknown server flags are kept as they are, the ad ones are left out", () => {
  const flags = byName(configuration(free()).out);
  assert.deepStrictEqual(flags.fixture_new, { name: "fixture_new", enabled: true, plans: ["free"] });
  assert.deepStrictEqual(flags.address_book, { name: "address_book", enabled: false, plans: [] });
  assert.ok(!("ads_fixture" in flags) && !("fixture_ad" in flags));
});

test("no flag is listed twice and the output is stable when fed back in", () => {
  const { out } = configuration(free());
  assert.strictEqual(new Set(out.features.map((f) => f.name)).size, out.features.length);
  assert.deepStrictEqual(configuration(out).out, out);
});

test("hide_upsells empties the upsells unless it is off", () => {
  for (const argument of [undefined, { hide_upsells: true }, { hide_upsells: "true" }])
    assert.deepStrictEqual(configuration(free(), { argument }).out.upsells, {});
  for (const argument of [{ hide_upsells: false }, { hide_upsells: "false" }])
    assert.deepStrictEqual(configuration(free(), { argument }).out.upsells, free().upsells);
});

test("error responses pass through, even when they are JSON", () => {
  assert.strictEqual(configuration({ errors: [{ error_message: "unauthorized" }] }, { status: 401 }).out, null);
  assert.strictEqual(configuration({ errors: [{ error_message: "unauthorized" }] }).out, null);
  assert.strictEqual(configuration(free(), { status: 500 }).out, null);
});

test("a configuration without the feature list still gets the known flags", () => {
  const { out } = configuration({ plan: { id: "free" } });
  assert.strictEqual(byName(out).hq_audio.enabled, true);
});

test("unexpected configuration bodies pass through", () => {
  for (const body of ["null", "[]", "{}", "42", "<html>", "", undefined])
    assert.strictEqual(configuration(body).out, null, String(body));
});

test("GraphQL: the upgrade entry points are emptied, the rest is kept", () => {
  const { out } = graphql({ data: { appleUpsellsLegacy: { navBar: { a: 1 }, tabBar: { b: 1 }, other: 1 } } });
  assert.deepStrictEqual(out, { data: { appleUpsellsLegacy: { navBar: null, tabBar: null, other: 1 } } });
});

test("GraphQL: other and unexpected responses pass through", () => {
  for (const body of [{ data: { me: {} } }, { data: { appleUpsellsLegacy: null } }, { errors: ["appleUpsellsLegacy"] }, '"appleUpsellsLegacy" <', "", undefined])
    assert.strictEqual(graphql(body).out, null);
});

console.log(passed + " tests passed");
