// Tests for Scripts/Badoo/google-ads.js with synthetic ad requests, and for the rules of the plugin.
// Run with: node tests/Badoo/test.js
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");

const ROOT = path.join(__dirname, "..", "..");
const SCRIPT = fs.readFileSync(path.join(ROOT, "Scripts", "Badoo", "google-ads.js"), "utf8");
const PLUGIN = fs.readFileSync(path.join(ROOT, "Plugins", "Badoo.lpx"), "utf8").replace(/\r\n/g, "\n");
const AD_MANAGER = "https://pubads.g.doubleclick.net/gampad/ads";
const ADMOB = "https://googleads.g.doubleclick.net/mads/gma";

function run(url, body) {
  const results = [];
  vm.runInNewContext(SCRIPT, {
    $request: { url, method: "POST", headers: {}, body },
    $done: (value) => { results.push(value); },
    console: { log: () => {} },
  });
  assert.strictEqual(results.length, 1, "$done() must be called exactly once");
  return results[0].response ? results[0].response.status : "allowed";
}
const form = (fields) => new URLSearchParams({ iu: "/1/fixture", ...fields, sz: "320x480" }).toString();

let passed = 0;
function test(name, fn) { fn(); passed++; console.log("ok - " + name); }

test("rewarded videos are allowed, with the parameters in the body or in the URL", () => {
  const rewarded = form({ format: "interstitial_mb", rbv: "1" });
  for (const url of [AD_MANAGER, ADMOB]) {
    assert.strictEqual(run(url, rewarded), "allowed");
    assert.strictEqual(run(url, new TextEncoder().encode(rewarded)), "allowed");
    assert.strictEqual(run(url + "?" + rewarded), "allowed");
  }
  assert.strictEqual(run(AD_MANAGER, "rbv=1"), "allowed");
});

test("banners, native ads and plain interstitials are blocked", () => {
  for (const format of ["320x50_mb", "320x50_as", "interstitial_mb"])
    for (const url of [AD_MANAGER, ADMOB]) assert.strictEqual(run(url, form({ format })), 404);
});

test("look-alike parameters do not count as rewarded", () => {
  for (const body of ["rbv=0", "rbv=10", "xrbv=1", "iu=rbv%3D1", "rbv="]) assert.strictEqual(run(AD_MANAGER, body), 404, body);
});

test("requests without readable parameters are blocked", () => {
  for (const body of [undefined, null, "", new Uint8Array([31, 139, 8, 0])]) assert.strictEqual(run(AD_MANAGER, body), 404);
});

test("the plugin sends the ad requests, and only them, to the script", () => {
  const pattern = new RegExp(/^http-request (\S+) script-path=\S+\/Scripts\/Badoo\/google-ads\.js,/m.exec(PLUGIN)[1]);
  for (const url of [AD_MANAGER, ADMOB, AD_MANAGER + "?a=1"]) assert.ok(pattern.test(url), url);
  for (const url of ["https://googleads.g.doubleclick.net/pagead/interaction/?a=1", "https://googleads.g.doubleclick.net/mads/static/sdk/native/sdk-core-v40.html", "https://pubads.g.doubleclick.net/gampad"])
    assert.ok(!pattern.test(url), url);
});

test("no rule rejects the hosts the rewarded videos need", () => {
  const rules = [...PLUGIN.matchAll(/^(DOMAIN|DOMAIN-SUFFIX),([^,]+),REJECT$/gm)];
  assert.ok(rules.length > 10);
  for (const host of ["pubads.g.doubleclick.net", "googleads.g.doubleclick.net", "pagead2.googlesyndication.com", "tpc.googlesyndication.com"])
    for (const [line, type, domain] of rules)
      assert.ok(!(host === domain || (type === "DOMAIN-SUFFIX" && host.endsWith("." + domain))), `${line} rejects ${host}`);
});

console.log(passed + " tests passed");
