// scripts/trial14.ts
var import_node_fs = require("node:fs");
var import_node_path = require("node:path");

// src/reckoning/trialEvents14.ts
var cohorts14 = ["First visit \xB7 new to card games", "Mobile card player", "Tabletop card player", "Crypt holder", "Other visitor"];
var offers14 = [
  ["Oath of Maris", 1.99],
  ["Oath of Maris", 3.99],
  ["Oath of Maris", 5.99]
];
var questions14 = [
  "Did you finish the first duel without coaching?",
  "Could you explain what decided the result?",
  "Could you explain resurrection?",
  "Did you choose to play again without a prompt?"
];

// scripts/trial14.ts
var valid = (v) => v?.version === "Crypt-16.0" && /^[0-9a-f]{24}$/.test(v.id) && Number.isInteger(v.cohort) && cohorts14[v.cohort] && [v.started, v.finished, v.followup].every((i) => Number.isInteger(i) && i >= 0) && v.finished <= v.started && v.started <= 500 && v.followup <= 31 && [v.first, v.buried, v.bluffed, v.within60].every((x) => typeof x === "boolean") && (!v.first || v.finished > 0) && (!v.within60 || v.first && v.started >= 2) && Array.isArray(v.playedDays) && v.playedDays.every((i) => Number.isInteger(i) && i >= 0 && i <= 30 && i <= v.followup) && (!v.started || v.playedDays.includes(0)) && Array.isArray(v.answers) && v.answers.length === 4 && v.answers.every((x) => x === null || typeof x === "boolean") && (v.offer === null || Number.isInteger(v.offer) && offers14[v.offer]) && [null, "declined", "unsure", "interested"].includes(v.demand) && (v.demand === null || v.offer !== null) && [v.visual, v.play].every((x) => x === null || Number.isInteger(x) && x >= 1 && x <= 10);
function report(data2) {
  function rate(test, eligible = () => true) {
    const group = data2.filter(eligible), n = group.length, k = group.filter(test).length;
    return { count: k, eligible: n, percent: n ? +(100 * k / n).toFixed(1) : null };
  }
  const started = (x) => x.started > 0;
  function rating(k) {
    const values = data2.map((v) => v[k]).filter((x) => x != null);
    return { n: values.length, average: values.length ? +(values.reduce((a, x) => a + x, 0) / values.length).toFixed(2) : null };
  }
  return {
    exports: data2.length,
    started: rate(started),
    firstActiveFinish: rate((x) => x.first, started),
    startedTwo: rate((x) => x.started >= 2, started),
    secondWithin60AfterActiveFirst: rate((x) => x.within60, started),
    secondWithin60AndReportsNoPrompt: rate((x) => x.within60 && x.answers[3] === true, started),
    fiveActiveFinishes: rate((x) => x.finished >= 5, started),
    firstBurial: rate((x) => x.buried, started),
    firstBluff: rate((x) => x.bluffed, started),
    answers: questions14.map((q, i) => ({ question: q, yes: rate((x) => x.answers[i] === true, (x) => started(x) && x.answers[i] != null), skipped: data2.filter((x) => started(x) && x.answers[i] == null).length })),
    day: [1, 7, 30].map((d) => ({ day: d, play: rate((x) => x.playedDays.includes(d), (x) => started(x) && x.followup > d) })),
    art: rating("visual"),
    play: rating("play"),
    statedInterest: offers14.map(([item, gbp], i) => ({
      item,
      gbp,
      shown: data2.filter((x) => x.offer === i).length,
      yes: rate((x) => x.demand === "interested", (x) => x.offer === i && x.demand != null),
      no: data2.filter((x) => x.offer === i && x.demand === "declined").length,
      unsure: data2.filter((x) => x.offer === i && x.demand === "unsure").length
    }))
  };
}
var dir = process.argv[2];
if (!dir) throw Error("Supply an export directory");
var files = /* @__PURE__ */ new Map();
for (const path of (0, import_node_fs.readdirSync)(dir).filter((k) => k.endsWith(".json"))) {
  const x = JSON.parse((0, import_node_fs.readFileSync)((0, import_node_path.join)(dir, path), "utf8"));
  if (!valid(x)) throw Error("Unrecognised export " + path);
  if (files.has(x.id)) throw Error("Duplicate study. Include one export per volunteer, preferably their last. " + path);
  files.set(x.id, x);
}
var data = [...files.values()];
if (!data.length) throw Error("No study exports found");
console.log(JSON.stringify({
  scope: "Self-selected files only. D1/7/30 use completed 24-hour bins after first story start. Survey interest is hypothetical. Missing exports can inflate rates.",
  all: report(data),
  groups: cohorts14.flatMap((group, i) => data.some((x) => x.cohort === i) ? [{ group, ...report(data.filter((x) => x.cohort === i)) }] : [])
}, null, 2));
