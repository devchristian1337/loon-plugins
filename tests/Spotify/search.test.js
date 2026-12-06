// Tests for Scripts/Spotify/spot-NoSearchAd.js with synthetic browsita responses.
// Run with: node tests/Spotify/search.test.js
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");

const SCRIPT = fs.readFileSync(path.join(__dirname, "..", "..", "Scripts", "Spotify", "spot-NoSearchAd.js"), "utf8");

function varint(v) {
  const out = [];
  while (v >= 0x80) { out.push((v % 0x80) | 0x80); v = Math.floor(v / 0x80); }
  out.push(v);
  return out;
}
function ld(no, payload) { return Buffer.concat([Buffer.from(varint(no * 8 + 2)), Buffer.from(varint(payload.length)), Buffer.from(payload)]); }
function str(no, s) { return ld(no, Buffer.from(s, "utf8")); }
function msg(...parts) { return Buffer.concat(parts); }

function run(body) {
  let result;
  const logs = [];
  vm.runInNewContext(SCRIPT, {
    $request: { url: "https://spclient.wg.spotify.com/browsita/v1/browse?timezone=Europe/Rome" },
    $response: { status: 200, headers: {}, body: body === undefined ? undefined : new Uint8Array(body) },
    $done: (value) => { result = value; },
    console: { log: (...a) => logs.push(a.join(" ")) },
    Uint8Array,
  });
  assert.ok(result !== undefined, "$done() must always be called");
  return { out: result.body === undefined ? null : Buffer.from(result.body), logs };
}

// --- fixture ----------------------------------------------------------------------------------------
const section = (id, contentField, content) => ld(1, msg(str(1, "spotify:section:" + id), ld(contentField, content)));
const tiles = msg(str(2, "spotify:genre:music"), str(2, "spotify:genre:podcasts"));
const tracking = (event) => ld(7, msg(str(1, event), ld(2, str(1, "https://aet.spotify.com/v2/t?p=fixture-" + event))));
const sponsored = msg(
  ld(1, ld(2, msg(str(1, "Trending"), str(2, "Sponsored recommendation")))),
  ld(2, str(1, "spotify:album:fixture")),
  ld(3, msg(str(4, "promotion-browse"), tracking("viewed"), tracking("clicked")))
);
const first = section("first", 2, tiles);
const last = section("last", 2, msg(tiles, tiles));
const page = msg(str(1, "fixture-request-id"), str(2, "spotify:page:fixture"));
const browse = (...sections) => msg(ld(1, msg(...sections)), ld(2, page));

let passed = 0;
function test(name, fn) { fn(); passed++; console.log("ok - " + name); }

test("a sponsored section (ad tracking URLs) is dropped, the others are kept byte for byte", () => {
  const { out, logs } = run(browse(first, section("sponsored", 7, sponsored), last));
  assert.deepStrictEqual(out, browse(first, last));
  assert.ok(logs.some((l) => /1 sponsored section removed/.test(l)), logs.join("\n"));
});

test("several sponsored sections are all dropped, whatever their content field", () => {
  const { out } = run(browse(section("a", 7, sponsored), first, section("b", 9, sponsored), last));
  assert.deepStrictEqual(out, browse(first, last));
});

test("a page without sponsored content passes through", () => {
  const { out, logs } = run(browse(first, last));
  assert.strictEqual(out, null);
  assert.ok(logs.some((l) => /no sponsored content found/.test(l)), logs.join("\n"));
});

test("the legacy sponsored block (large field 6) is still renumbered to an unknown field", () => {
  const block = Buffer.alloc(13000, 0x41);
  const { out } = run(browse(first, section("legacy", 6, block), last));
  const expected = browse(first, ld(1, msg(str(1, "spotify:section:legacy"), ld(1000, block))), last);
  assert.deepStrictEqual(out, expected);
});

test("a small field 6 is regular content and is kept", () => {
  assert.strictEqual(run(browse(first, section("small", 6, tiles), last)).out, null);
});

test("the output is stable when fed back in", () => {
  const { out } = run(browse(first, section("sponsored", 7, sponsored), last));
  assert.strictEqual(run(out).out, null);
});

test("unparsable and missing bodies pass through", () => {
  assert.strictEqual(run(Buffer.from([0x0a, 0xff, 0xff, 0xff])).out, null);
  assert.strictEqual(run(Buffer.from("not a protobuf with aet.spotify.com inside")).out, null);
  assert.strictEqual(run(undefined).out, null);
});

console.log(passed + " tests passed");
