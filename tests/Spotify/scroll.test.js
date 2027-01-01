// Tests for Scripts/Spotify/spot-NoScrollAd.js and spot-gabo.js with synthetic messages.
// Run with: node tests/Spotify/scroll.test.js
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");

const read = (name) => fs.readFileSync(path.join(__dirname, "..", "..", "Scripts", "Spotify", name), "utf8");
const SCROLL = read("spot-NoScrollAd.js");
const GABO = read("spot-gabo.js");

function varint(v) {
  const out = [];
  while (v >= 0x80) { out.push((v % 0x80) | 0x80); v = Math.floor(v / 0x80); }
  out.push(v);
  return out;
}
function ld(no, payload) { return Buffer.concat([Buffer.from(varint(no * 8 + 2)), Buffer.from(varint(payload.length)), Buffer.from(payload)]); }
function str(no, s) { return ld(no, Buffer.from(s, "utf8")); }
function msg(...parts) { return Buffer.concat(parts); }

function execute(script, globals) {
  const results = [];
  vm.runInNewContext(script, { $done: (value) => { results.push(value); }, console: { log: () => {} }, Uint8Array, ...globals });
  assert.strictEqual(results.length, 1, "$done() must be called exactly once");
  return results[0];
}
function scroll(body) {
  const result = execute(SCROLL, {
    $request: { url: "https://spclient.wg.spotify.com/scrollsita/v1/scroll/spotify:track:fixture" },
    $response: { status: 200, headers: {}, body: body === undefined ? undefined : new Uint8Array(body) },
  });
  return result.body === undefined ? null : Buffer.from(result.body);
}

// The ad block is large enough for the enclosing lengths to need more bytes.
const ad = str(1, "fixture ad ".repeat(20));
const regular = msg(str(1, "spotify:track:fixture"), Buffer.from([0x10, 0x05]));

let passed = 0;
function test(name, fn) { fn(); passed++; console.log("ok - " + name); }

test("a top-level ad block is renumbered to an unknown field, the rest is kept byte for byte", () => {
  assert.deepStrictEqual(scroll(msg(ld(2, regular), ld(30, ad), ld(3, regular))), msg(ld(2, regular), ld(1000, ad), ld(3, regular)));
});

test("a nested ad block is renumbered and the enclosing lengths are recomputed", () => {
  const page = (no) => msg(ld(2, regular), ld(1, ld(4, msg(ld(2, regular), ld(no, ad)))));
  assert.deepStrictEqual(scroll(page(30)), page(1000));
});

test("a feed without the ad block passes through", () => {
  assert.strictEqual(scroll(msg(ld(2, regular), ld(3, regular))), null);
});

test("the output is stable when fed back in", () => {
  assert.strictEqual(scroll(scroll(msg(ld(2, regular), ld(30, ad)))), null);
});

test("unparsable and missing bodies pass through", () => {
  assert.strictEqual(scroll(Buffer.from([0x0a, 0xff, 0xff, 0xff])), null);
  assert.strictEqual(scroll(Buffer.from("<html>")), null);
  assert.strictEqual(scroll(undefined), null);
});

test("gabo requests are answered locally with an empty 200", () => {
  const { response } = execute(GABO, { $request: { url: "https://spclient.wg.spotify.com/gabo-receiver-service/v3/events" } });
  assert.strictEqual(response.status, 200);
  assert.strictEqual(response.body, "");
  assert.strictEqual(response.headers["content-length"], "0");
});

console.log(passed + " tests passed");
