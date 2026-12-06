// Tests for Scripts/Spotify/spot-NoHomeAd.js with synthetic casita responses.
// Run with: node tests/Spotify/home.test.js
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");

const SCRIPT = fs.readFileSync(path.join(__dirname, "..", "..", "Scripts", "Spotify", "spot-NoHomeAd.js"), "utf8");
const MAIN = "https://gew4-spclient.spotify.com:443/casita/v1/home/default?eagerload=fixture";

function varint(v) {
  const out = [];
  while (v >= 0x80) { out.push((v % 0x80) | 0x80); v = Math.floor(v / 0x80); }
  out.push(v);
  return out;
}
function ld(no, payload) { return Buffer.concat([Buffer.from(varint(no * 8 + 2)), Buffer.from(varint(payload.length)), Buffer.from(payload)]); }
function str(no, s) { return ld(no, Buffer.from(s, "utf8")); }
function msg(...parts) { return Buffer.concat(parts); }

function run(body, { url = MAIN, argument } = {}) {
  let result;
  const logs = [];
  vm.runInNewContext(SCRIPT, {
    $request: { url },
    $argument: argument,
    $response: { status: 200, headers: {}, body: body === undefined ? undefined : new Uint8Array(body) },
    $done: (value) => { result = value; },
    console: { log: (...a) => logs.push(a.join(" ")) },
    Uint8Array,
    Set,
  });
  assert.ok(result !== undefined, "$done() must always be called");
  return { out: result.body === undefined ? null : Buffer.from(result.body), logs };
}

// --- fixture ----------------------------------------------------------------------------------------
const section = (id, name, contentField, content) =>
  ld(1, msg(ld(1, str(1, "spotify:section:" + id + "|" + name)), ld(contentField, content)));
const shelf = msg(str(1, "Fixture shelf"), str(2, "spotify:playlist:fixture"));
const shortcuts = section("s1", "shortcuts", 2, shelf);
const mixes = section("s2", "your-top-mixes", 3, shelf);
const brandAd = section("s3", "brand-ad", 20, msg(str(1, "Fixture brand"), str(2, "https://example.com/ad")));
const legacyAd = section("s4", "home-promo", 21, shelf);
const episodes = (id) => section(id, "podcast-recs-wide-deep-mixed-1d", 4, msg(str(1, "Episodes to try"), str(2, "spotify:episode:fixture")));
const tail = msg(ld(2, str(1, "fixture-tail")), ld(999, str(1, "fixture-unknown")));
const home = (...sections) => msg(ld(1, msg(...sections)), tail);

const ON = { hide_podcast_recs: true };
let passed = 0;
function test(name, fn) { fn(); passed++; console.log("ok - " + name); }

test("ad sections are dropped by name and by content field, the rest is kept byte for byte", () => {
  const { out, logs } = run(home(shortcuts, brandAd, mixes, legacyAd));
  assert.deepStrictEqual(out, home(shortcuts, mixes));
  assert.ok(logs.some((l) => /removed section brand-ad/.test(l)), logs.join("\n"));
});

test("podcast recommendations are kept when the switch is off or missing", () => {
  const body = home(shortcuts, episodes("p1"), mixes);
  assert.strictEqual(run(body).out, null);
  assert.strictEqual(run(body, { argument: { hide_podcast_recs: false } }).out, null);
  assert.strictEqual(run(body, { argument: { hide_podcast_recs: "false" } }).out, null);
  assert.strictEqual(run(body, { argument: "hide_podcast_recs=true" }).out, null);
});

test("podcast recommendations are dropped when the switch is on, with ads", () => {
  const body = home(shortcuts, brandAd, episodes("p1"), mixes, episodes("p2"));
  const { out, logs } = run(body, { argument: ON });
  assert.deepStrictEqual(out, home(shortcuts, mixes));
  assert.ok(logs.some((l) => /hidden 2 podcast recommendation sections/.test(l)), logs.join("\n"));
  assert.deepStrictEqual(run(body, { argument: { hide_podcast_recs: "true" } }).out, home(shortcuts, mixes));
});

test("the feeds behind the chips keep their podcast sections", () => {
  const body = home(episodes("p1"), brandAd, episodes("p2"));
  const url = "https://gew4-spclient.spotify.com:443/casita/v1/home/podcast-chip?eagerload=fixture";
  assert.deepStrictEqual(run(body, { url, argument: ON }).out, home(episodes("p1"), episodes("p2")));
});

test("a feed with nothing to remove passes through", () => {
  assert.strictEqual(run(home(shortcuts, mixes), { argument: ON }).out, null);
});

test("unparsable and missing bodies pass through", () => {
  assert.strictEqual(run(Buffer.from([0x0a, 0xff, 0xff, 0xff]), { argument: ON }).out, null);
  assert.strictEqual(run(Buffer.from("not a protobuf"), { argument: ON }).out, null);
  assert.strictEqual(run(undefined, { argument: ON }).out, null);
});

console.log(passed + " tests passed");
