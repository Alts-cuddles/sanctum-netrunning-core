"use strict";
// Foundry V12 / CPR 0.92.4 and Foundry V13 / CPR 0.93 paths: Jack In button on the sheet's NET actions
// (V1 jQuery sheet in ui.windows vs ApplicationV2 sheet in foundry.applications.instances), the chat hook name,
// and the FilePicker class. Run: node tests/v12-v13-test.js  (JSDOM_NODE_MODULES=<folder with jsdom> for the DOM checks)
const fs = require("fs");
const path = require("path");
const vm = require("vm");

let passed = 0, failed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log("PASS " + name); }
  catch (err) { failed++; console.log("FAIL " + name + "\n     " + err.message); }
}
function assert(cond, msg) { if (!cond) throw new Error(msg); }

function extract(src, start) {
  const i = src.indexOf(start);
  if (i < 0) throw new Error("not found: " + start);
  let depth = 0;
  for (let j = src.indexOf("{", i); j < src.length; j++) {
    if (src[j] === "{") depth++;
    else if (src[j] === "}" && --depth === 0) return src.slice(i, j + 1);
  }
  throw new Error("unbalanced: " + start);
}
const jackSrc = fs.readFileSync(path.join(__dirname, "../scripts/jackin.js"), "utf8");
const mapperSrc = fs.readFileSync(path.join(__dirname, "../scripts/mapper.js"), "utf8");
const fns = extract(jackSrc, "function addJackButton(root)") + "\n" + extract(jackSrc, "function bindJackSheets()");
const pickerSrc = extract(mapperSrc, "function netarchFilePicker()");
const hookLine = mapperSrc.split(/\r?\n/).find(l => l.startsWith("const NETARCH_CHAT_HOOK"));

function run(code, ctx) { vm.createContext(ctx); return vm.runInContext(code, ctx); }

test("chat hook: renderChatMessage on V12, renderChatMessageHTML on V13", () => {
  const pick = g => run(hookLine + "\nNETARCH_CHAT_HOOK", { game: { release: { generation: g } } });
  assert(pick(12) === "renderChatMessage", "V12");
  assert(pick(13) === "renderChatMessageHTML", "V13");
  assert(run(hookLine + "\nNETARCH_CHAT_HOOK", { game: {} }) === "renderChatMessage", "no release info falls back to V12 hook");
});
test("FilePicker: the V12 global, or V13's foundry.applications.apps.FilePicker.implementation", () => {
  const G = { name: "global" }, V13 = { name: "v13" };
  assert(run(pickerSrc + "\nnetarchFilePicker()", { FilePicker: G, foundry: { applications: { apps: {} } } }) === G, "V12");
  assert(run(pickerSrc + "\nnetarchFilePicker()", { FilePicker: G, foundry: { applications: { apps: { FilePicker: { implementation: V13 } } } } }) === V13, "V13");
});

let JSDOM = null;
for (const dir of [process.env.JSDOM_NODE_MODULES, path.join(__dirname, "../node_modules")].filter(Boolean)) {
  try { JSDOM = require(path.join(dir, "jsdom")).JSDOM; break; } catch (err) {}
}
// CPR's cpr-netActions.hbs (same markup in 0.92.4 and 0.93), rendered for one cyberdeck.
const NET_ACTIONS = `<div class="net-actions"><ol>
  <li class="items-header flexrow"><a class="rollable" data-roll-type="interfaceAbility" data-interface-ability="scanner">Scanner</a></li>
  <hr/>
  <li class="items-header text-padding-left-smallest flexrow"><a class="rollable" data-roll-type="interfaceAbility" data-interface-ability="defense">Defense</a></li>
  <li class="items-header text-padding-left-smallest flexrow"><a class="rollable" data-roll-type="interfaceAbility" data-interface-ability="speed">Speed</a></li>
</ol></div>`;
if (!JSDOM) console.log("(Jack In DOM checks skipped: jsdom not found; set JSDOM_NODE_MODULES)");
else {
  function setup(generation) {
    const { window } = new JSDOM(`<!doctype html><body></body>`);
    const ctx = { document: window.document, game: { release: { generation } }, ui: { windows: {} }, foundry: { applications: { instances: new Map() } }, chosen: 0 };
    run(fns + "\nfunction chooseAccess() { chosen++; }\nthis.addJackButton = addJackButton; this.bindJackSheets = bindJackSheets;", ctx);
    const sheet = () => { const el = window.document.createElement("form"); el.innerHTML = NET_ACTIONS; window.document.body.appendChild(el); return el; };
    return { ctx, window, sheet };
  }
  test("V12: render hook with jQuery-like html adds one Jack in row after Speed", () => {
    const { ctx, sheet } = setup(12);
    const el = sheet();
    ctx.addJackButton([el][0]);
    ctx.addJackButton(el);
    const jack = el.querySelectorAll(".na-jack-in");
    assert(jack.length === 1, "one button, got " + jack.length);
    assert(jack[0].previousElementSibling.classList.contains("na-jack-rule"), "rule before it");
    assert(jack[0].previousElementSibling.previousElementSibling.textContent.trim() === "Speed", "after Speed");
    assert(!jack[0].querySelector("[data-action], .rollable") && !jack[0].dataset.rollType, "not a CPR roll link");
  });
  test("V13: render hook HTMLElement; click opens Jack in and does not reach the sheet's delegated click handler", () => {
    const { ctx, window, sheet } = setup(13);
    const el = sheet();
    let sheetClicks = 0;
    el.addEventListener("click", () => sheetClicks++); // ApplicationV2 handles data-action clicks on the app element
    const html = el; // V13 passes an HTMLElement; the module uses html?.[0] || html
    ctx.addJackButton(html?.[0] || html);
    const jack = el.querySelector(".na-jack-in");
    assert(jack, "button added");
    jack.dispatchEvent(new window.MouseEvent("click", { bubbles: true, cancelable: true }));
    assert(ctx.chosen === 1, "chooseAccess called");
    assert(sheetClicks === 0, "click stopped at the button");
  });
  test("V13: sheets already open are found in foundry.applications.instances; V12 only looks at ui.windows", () => {
    const v13 = setup(13);
    const a = v13.sheet();
    v13.ctx.foundry.applications.instances.set("s", { actor: {}, element: a });
    v13.ctx.bindJackSheets();
    assert(a.querySelectorAll(".na-jack-in").length === 1, "V13 open V2 sheet gets the button");
    const v12 = setup(12);
    const b = v12.sheet(), c = v12.sheet();
    v12.ctx.ui.windows = { 1: { actor: {}, element: [b] } };
    v12.ctx.foundry.applications.instances.set("s", { actor: {}, element: c });
    v12.ctx.bindJackSheets();
    assert(b.querySelectorAll(".na-jack-in").length === 1, "V12 V1 sheet gets the button");
    assert(c.querySelectorAll(".na-jack-in").length === 0, "V12 ignores ApplicationV2 instances, as before");
  });
}
console.log(`${passed}/${passed + failed} passed`);
if (failed) process.exitCode = 1;
