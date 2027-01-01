// Tests for the built scripts Scripts/YouTube/request.min.js and response.min.js with synthetic
// messages, and for their alignment with the sources in src/YouTube.
// Run with: node tests/YouTube/test.js
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");
const { createHash } = require("crypto");

const ROOT = path.join(__dirname, "..", "..");
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), "utf8");
const SCRIPTS = { request: read("Scripts", "YouTube", "request.min.js"), response: read("Scripts", "YouTube", "response.min.js") };
const API = "https://youtubei.googleapis.com/youtubei/v1/";
const PROTOBUF = "application/x-protobuf";
const USER_AGENT = "com.google.ios.youtube/20.50.1 (iPhone16,2; U; CPU iOS 26_0 like Mac OS X)";

function varint(v) {
  const out = [];
  while (v >= 0x80) { out.push((v % 0x80) | 0x80); v = Math.floor(v / 0x80); }
  out.push(v);
  return out;
}
function ld(no, payload) { return Buffer.concat([Buffer.from(varint(no * 8 + 2)), Buffer.from(varint(payload.length)), Buffer.from(payload)]); }
function int(no, value) { return Buffer.from([...varint(no * 8), ...varint(value)]); }
function str(no, s) { return ld(no, Buffer.from(s, "utf8")); }
function msg(...parts) { return Buffer.concat(parts); }

function execute(kind, { url, method = "POST", body, type = PROTOBUF, status = 200, argument = {} }) {
  const results = [];
  const payload = Buffer.isBuffer(body) ? new Uint8Array(body) : body;
  const headers = { "User-Agent": USER_AGENT, "Content-Type": type };
  const context = {
    $loon: "iPhone16,2 26.0 3.5.1(983)",
    $argument: { log_enabled: false, log_level: "info", capture_budget: "32", ...argument },
    $request: { url, method, headers, body: kind === "request" ? payload : undefined },
    $persistentStore: { read: () => null, write: () => true },
    $notification: { post: () => {} },
    $done: (value) => { results.push(value); },
    console: { log: () => {} },
    Uint8Array, ArrayBuffer, TextDecoder, TextEncoder,
  };
  if (kind === "response") context.$response = { status, headers: { "Content-Type": type }, body: payload };
  vm.runInNewContext(SCRIPTS[kind], context, { timeout: 10000 });
  assert.strictEqual(results.length, 1, "$done() must be called exactly once");
  return results[0];
}
const bytes = (result) => (result.body === undefined ? null : Buffer.from(result.body));
const response = (endpoint, body, argument) => bytes(execute("response", { url: API + endpoint, body, argument }));
const request = (endpoint, body, argument) => bytes(execute("request", { url: API + endpoint, body, argument }));

// --- fixtures ---------------------------------------------------------------------------------------
const playability = ld(2, int(1, 0));
const streaming = ld(4, str(1, "fixture-stream"));
const video = (id) => ld(1, ld(999999, str(1, id)));
const ad = ld(1, ld(424701016, str(1, "fixture-ad")));
const section = (...items) => ld(1, ld(50195462, msg(...items)));
const home = (...sections) => ld(9, ld(58173949, ld(1, ld(58174010, ld(4, ld(49399797, msg(...sections)))))));
const tab = (id) => ld(1, ld(117501096, msg(str(1, "fixture"), str(10, id))));
const create = ld(1, ld(318370163, str(2, "pivot-creation")));
const guide = (...items) => msg(str(1, "fixture"), ld(4, ld(117866661, msg(...items))));

let passed = 0;
function test(name, fn) { fn(); passed++; console.log("ok - " + name); }

test("the built scripts come from the current sources", () => {
  for (const name of ["request", "response"]) {
    const sha = (text) => createHash("sha256").update(text).digest("hex");
    const source = read("src", "YouTube", name + ".js");
    const built = /Source SHA-256: ([0-9a-f]{64})/.exec(SCRIPTS[name])[1];
    // The sources may be checked out with CRLF line endings.
    assert.ok([sha(source), sha(source.replace(/\r\n/g, "\n"))].includes(built), name + ".min.js is outdated: run npm run build");
  }
});

test("player: the ad fields are removed, playability and streams are kept byte for byte", () => {
  assert.deepStrictEqual(response("player", msg(playability, streaming, ld(7, str(1, "ad")), ld(68, str(1, "ad")))), msg(playability, streaming));
});

test("player: a response without ads passes through", () => {
  assert.strictEqual(response("player", msg(playability, streaming)), null);
});

test("player: background playback is only enabled by its switch", () => {
  const enabled = response("player", msg(playability, streaming), { background_playback: true });
  assert.ok(enabled && !enabled.equals(msg(playability, streaming)));
  assert.strictEqual(response("player", msg(playability, streaming), { background_playback: "false" }), null);
});

test("player: the ad keys of a JSON response are removed", () => {
  const clean = { playabilityStatus: { status: "OK" }, streamingData: { formats: [] } };
  const body = JSON.stringify({ ...clean, adPlacements: [{}], playerAds: [{}], adSlots: [{}] });
  const result = execute("response", { url: API + "player", body, type: "application/json" });
  assert.deepStrictEqual(JSON.parse(result.body), clean);
});

test("browse: an ad card is removed, the videos are kept byte for byte", () => {
  assert.deepStrictEqual(response("browse", home(section(video("a"), ad, video("b")))), home(section(video("a"), video("b"))));
});

test("browse: a feed without ads passes through", () => {
  assert.strictEqual(response("browse", home(section(video("a")), section(video("b")))), null);
});

test("guide: the Shorts tab and the Create button follow their switches", () => {
  const bar = guide(tab("FEwhat_to_watch"), tab("pivot-shorts"), create, tab("FElibrary"));
  const run = (shorts, button) => response("guide", bar, { hide_shorts_tab: shorts, hide_create_button: button });
  assert.deepStrictEqual(run(true, false), guide(tab("FEwhat_to_watch"), create, tab("FElibrary")));
  assert.deepStrictEqual(run(false, "true"), guide(tab("FEwhat_to_watch"), tab("pivot-shorts"), tab("FElibrary")));
  assert.deepStrictEqual(run(true, true), guide(tab("FEwhat_to_watch"), tab("FElibrary")));
  assert.strictEqual(run(false, false), null);
});

test("player request: the ad signals are removed and the no-ad flag is set", () => {
  const client = ld(1, msg(str(1, "it"), str(2, "IT")));
  const body = msg(ld(1, msg(client, ld(9, str(1, "signals")))), str(2, "fixture-video"), ld(4, ld(1, msg(int(1, 5), ld(12, str(1, "ad"))))));
  assert.deepStrictEqual(request("player", body), msg(ld(1, client), str(2, "fixture-video"), ld(4, ld(1, msg(int(1, 5), int(50, 1))))));
});

test("player request: the region changes only when one is selected", () => {
  const body = (gl) => msg(ld(1, ld(1, msg(str(1, "it"), str(2, gl)))), str(2, "fixture-video"));
  assert.deepStrictEqual(request("player", body("IT"), { playback_region: "US" }), body("US"));
  assert.strictEqual(request("player", body("IT"), { playback_region: "original" }), null);
});

test("ad break requests are answered locally with an empty 200", () => {
  const { response: local } = execute("request", { url: API + "player/ad_break", body: str(1, "fixture") });
  assert.strictEqual(local.status, 200);
  assert.strictEqual(local.body.length, 0);
});

test("subtitles: the target language is added once", () => {
  const url = "https://www.youtube.com/api/timedtext?v=fixture&lang=it";
  const translate = (u) => execute("request", { url: u, method: "GET", argument: { translation_enabled: true, translation_target: "en-US" } }).url;
  const translated = translate(url);
  assert.ok(translated, "the request must be rewritten");
  assert.match(new URL(translated).searchParams.get("tlang"), /^en/);
  assert.strictEqual(new URL(translated).searchParams.get("v"), "fixture");
  assert.strictEqual(translate(translated), undefined);
});

test("error, unparsable and missing bodies pass through", () => {
  const bodies = [Buffer.alloc(0), Buffer.from([0x0a, 0xff, 0xff, 0xff, 0x0f, 1]), Buffer.from("<html>503</html>"), undefined];
  for (const endpoint of ["browse", "next", "search", "player", "get_watch", "reel/reel_watch_sequence", "guide", "config", "log_event"])
    for (const body of bodies)
      assert.strictEqual(response(endpoint, body, { hide_shorts_tab: true }), null, endpoint);
  for (const endpoint of ["player", "get_watch", "log_event"])
    for (const body of bodies) assert.strictEqual(request(endpoint, body), null, endpoint);
  const failed = execute("response", { url: API + "player", status: 503, body: msg(playability, ld(7, str(1, "ad"))) });
  assert.strictEqual(failed.body, undefined);
});

console.log(passed + " tests passed");
