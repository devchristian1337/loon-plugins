// Checks changelog.json, which the site publishes on its changelog page at every deploy: every entry
// is complete, and every plugin has an entry for its latest update ("#!date" in the .lpx file).
// Run with: node tests/Changelog/test.js
const fs = require("fs");
const path = require("path");
const assert = require("assert");

const ROOT = path.join(__dirname, "..", "..");
const LANGUAGES = ["en", "zh", "es", "de", "fr", "it"];
const entries = JSON.parse(fs.readFileSync(path.join(ROOT, "changelog.json"), "utf8"));
const dates = Object.fromEntries(
  fs.readdirSync(path.join(ROOT, "Plugins")).filter((file) => file.endsWith(".lpx")).map((file) => {
    const date = /^#!date\s*=\s*(\d{4}-\d{2}-\d{2})\s*$/m.exec(fs.readFileSync(path.join(ROOT, "Plugins", file), "utf8"));
    assert.ok(date, `${file} has no #!date`);
    return [path.basename(file, ".lpx").toLowerCase(), date[1]];
  })
);

let passed = 0;
function test(name, fn) { fn(); passed++; console.log("ok - " + name); }

test("every entry is complete, with its text in every language", () => {
  for (const { id, plugins, date, type, commit, text } of entries) {
    assert.match(id, /^[A-Za-z]\w*$/);
    assert.ok(plugins.length > 0, `${id}: no plugins`);
    for (const plugin of plugins) assert.ok(plugin in dates, `${id}: unknown plugin "${plugin}"`);
    assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(date)), `${id}: invalid date "${date}"`);
    assert.ok(["new", "improved", "fixed"].includes(type), `${id}: unknown type "${type}"`);
    if (commit !== undefined) assert.match(commit, /^[0-9a-f]{7,40}$/, `${id}: invalid commit`);
    for (const language of LANGUAGES) assert.ok(text[language] && text[language].trim(), `${id}: no text in "${language}"`);
  }
});

test("the ids are unique and the newest entries come first", () => {
  assert.strictEqual(new Set(entries.map(({ id }) => id)).size, entries.length);
  entries.slice(1).forEach(({ id, date }, i) => assert.ok(date <= entries[i].date, `${id} is newer than the entry above it`));
});

test("the latest update of every plugin has an entry", () => {
  for (const [plugin, updated] of Object.entries(dates)) {
    const latest = entries.find(({ plugins }) => plugins.includes(plugin));
    assert.ok(latest && latest.date >= updated, `${plugin} was updated on ${updated}: add the change to changelog.json`);
  }
});

console.log(passed + " tests passed");
