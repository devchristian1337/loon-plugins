// Tests for Scripts/Tinder/tinder-adblock.js with synthetic responses.
// Run with: node tests/Tinder/test.js
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");

const SCRIPT = fs.readFileSync(path.join(__dirname, "..", "..", "Scripts", "Tinder", "tinder-adblock.js"), "utf8");
const META = "https://api.gotinder.com/v2/meta";
const PROFILE = "https://api.gotinder.com/v2/profile?include=purchase,plus_control,entrypoints,campaigns,paywalls";

function run(url, body) {
  const results = [];
  vm.runInNewContext(SCRIPT, {
    $request: { url },
    $response: { status: 200, headers: {}, body: typeof body === "string" || body === undefined ? body : JSON.stringify(body) },
    $done: (value) => { results.push(value); },
    console: { log: () => {} },
  });
  assert.strictEqual(results.length, 1, "$done() must be called exactly once");
  return results[0].body === undefined ? null : JSON.parse(results[0].body);
}

let passed = 0;
function test(name, fn) { fn(); passed++; console.log("ok - " + name); }

test("meta: the ad cadence and the ad levers are neutralized, the rest is kept", () => {
  const out = run(META, {
    meta: { status: 200 },
    data: {
      ads: { card_stack: { cadence: 8, provider: "fixture" } },
      levers: {
        "ads.explore_ads_enabled": { value: true },
        "matches.platinum_upsell_enabled": { value: true },
        "ads.hide_ads": { value: false },
        "ads.cadence": { value: 8 },
        "ads.secondary_cadence": { value: 20 },
        "fixture.other_enabled": { value: true },
      },
    },
  });
  assert.deepStrictEqual(out, {
    meta: { status: 200 },
    data: {
      ads: { card_stack: { cadence: 1000000, provider: "fixture" } },
      levers: {
        "ads.explore_ads_enabled": { value: false },
        "matches.platinum_upsell_enabled": { value: false },
        "ads.hide_ads": { value: true },
        "ads.cadence": { value: 1000000 },
        "ads.secondary_cadence": { value: 1000000 },
        "fixture.other_enabled": { value: true },
      },
    },
  });
});

test("meta: levers of an unexpected type are kept and missing ones are not added", () => {
  const data = { levers: { "ads.explore_ads_enabled": { value: "variant" }, "ads.cadence": { value: "8" } } };
  assert.deepStrictEqual(run(META, { data }), { data });
});

test("profile: ads are hidden and the paywall entry points emptied, premium features are not unlocked", () => {
  const purchase = { subscription: null };
  const out = run(PROFILE, {
    data: {
      feature_access: { ad_features: { hide_ads: false }, likes_you: { enabled: false } },
      plus_control: { hide_ads: false, hide_age: false },
      entrypoints: [{ id: 1 }],
      campaigns: { campaigns: [{ id: 1 }] },
      purchase,
    },
  });
  assert.deepStrictEqual(out.data, {
    feature_access: { ad_features: { hide_ads: true }, likes_you: { enabled: false } },
    plus_control: { hide_ads: true, hide_age: false },
    entrypoints: [],
    campaigns: { campaigns: [] },
    purchase,
  });
});

test("profile: missing sections are not added", () => {
  assert.deepStrictEqual(run(PROFILE, { data: { purchase: {} } }), { data: { purchase: {} } });
});

test("errors and unexpected bodies pass through", () => {
  for (const url of [META, PROFILE])
    for (const body of [{ error: { code: 401 } }, { data: [] }, "null", "[]", "<html>", "", undefined])
      assert.strictEqual(run(url, body), null);
});

console.log(passed + " tests passed");
