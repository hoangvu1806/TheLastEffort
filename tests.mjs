import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  answered,
  correct,
  create,
  paper,
  score,
  remaining,
} from "./engine.mjs";
import { catalog } from "./catalog.mjs";
function validObjective(q) {
  if (q.kind === "blank")
    return (
      q.accept.length > 0 && q.accept.every((v) => v.trim() && correct(q, v))
    );
  if (q.kind === "multi")
    return (
      [4, 5, 6].includes(q.o.length) &&
      new Set(q.o).size === q.o.length &&
      q.a.length >= 2 &&
      q.a.length < q.o.length &&
      q.a.every((i) => q.o[i]) &&
      new Set(q.a).size === q.a.length &&
      q.ex
    );
  return q.o.length === 4 && new Set(q.o).size === 4 && q.o[q.a] && q.ex;
}
function checkKinds(qs) {
  assert.deepEqual(
    ["multi", "blank", "scenario"].map(
      (k) => qs.filter((q) => q.kind === k).length,
    ),
    [7, 7, 18],
  );
  assert.equal(qs.filter((q) => q.hint).length, 18);
  assert.deepEqual(
    qs
      .filter((q) => q.kind === "multi")
      .map((q) => q.o.length)
      .sort(),
    [4, 4, 4, 5, 5, 6, 6],
  );
  assert.equal(qs.filter((q) => q.caseId && q.d === 2).length, 6);
  assert.ok(qs.filter((q) => !q.hint).every((q) => q.o || q.accept));
}
test("Exact sets, blanks and unanswered items", () => {
  const multi = { kind: "multi", a: [0, 2] };
  assert.ok(correct(multi, [2, 0]));
  for (const x of [undefined, [], [0], [0, 2, 3], [2, 2]])
    assert.ok(!correct(multi, x));
  assert.ok(!answered(multi, []));
  assert.ok(correct({ kind: "blank", accept: ["0.5"] }, " 0,50 "));
  assert.ok(correct({ kind: "blank", accept: ["Thought"] }, " thought "));
  assert.ok(!correct({ kind: "blank", accept: ["0"] }, " "));
  assert.ok(!correct({ kind: "blank", accept: ["Action"] }, "Thought"));
});
const original = catalog(3).bank;
for (const t of [1, 2, 3, 4]) {
  const { bank, titles, sections, tips } = catalog(t);
  test("Track " + t + " bank & wiki", () => {
    assert.equal(
      bank.length,
      t === 3 ? 671 : original.filter((q) => q.day <= 15).length + 208,
    );
    assert.equal(titles.length, 28);
    assert.deepEqual(
      bank.filter((q) => q.day <= 15).map((q) => q.q),
      original.filter((q) => q.day <= 15).map((q) => q.q),
    );
    assert.equal(bank.filter((q) => q.topic).length, 24);
    assert.equal(bank.filter((q) => q.day <= 15).length, 428);
    assert.equal(bank.filter((q) => q.day <= 15 && q.days).length, 46);
    assert.deepEqual(
      tips.map((g) => g.length),
      [20, 13],
    );
    for (const [phase, group] of tips.entries()) {
      assert.equal(new Set(group.map((t) => t.day)).size, phase ? 13 : 15);
      for (const tip of group) {
        assert.ok(tip.rule && tip.answer && tip.quiz && tip.title);
        assert.equal(tip.day > 15, !!phase);
        assert.ok(
          bank.some(
            (q) =>
              q.day === tip.day && (tip.math ? q.topic : !q.topic && q.d >= 2),
          ),
        );
      }
    }
    assert.equal(new Set(bank.map((q) => q.q)).size, bank.length);
    for (const q of bank) {
      if (q.hint)
        assert.ok(
          q.criteria.length ===
            (q.caseId ? 1 : q.kind === "extended" ? 3 : 2) &&
            q.ex &&
            !q.o,
        );
      else assert.ok(validObjective(q));
      if (q.days) assert.ok(new Set(q.days).size > 1);
    }
    for (let d = 1; d <= 28; d++) {
      const prefix = t !== 3 && d > 15 ? "t" + t + "/" : "";
      const html = fs.readFileSync("data/wiki/" + prefix + d + ".html", "utf8");
      assert.equal(html.match(/<h3>/g).length, sections[d - 1].length);
      assert.ok(html.length > 1800);
      if (prefix) {
        assert.equal(bank.filter((q) => !q.kind && q.day === d).length, 12);
        assert.ok(html.includes("Track " + t + " · Bài " + d));
        assert.equal(html.match(/<details>/g).length, 4);
      }
    }
    console.log("Track", t, bank.length, bank.filter((q) => q.hint).length);
  });
  test("Track " + t + " 500 exam draws & save/restore", () => {
    for (let n = 0; n < 500; n++) {
      const ids = paper(bank, n),
        qs = ids.map((id) => bank[id]);
      assert.equal(new Set(ids).size, 85);
      assert.equal(qs.filter((q) => q.day <= 15).length, 43 - (n % 2));
      assert.deepEqual(
        [1, 2, 3].map((d) => qs.filter((q) => q.d === d).length),
        [21, 38, 26],
      );
      assert.equal(new Set(qs.map((q) => q.day)).size, 28);
      for (const phase of [false, true]) {
        const cases = qs.filter((q) => q.days && q.day > 15 === phase);
        assert.equal(cases.length, 11);
        assert.equal(cases.filter((q) => q.d === 3).length, 5);
        assert.ok(
          cases.every(
            (q) => q.days.length > 1 && q.days.every((d) => d > 15 === phase),
          ),
        );
      }
      const run = create(ids, true, "test", bank, 100);
      const counts = Object.values(
        Object.groupBy(
          qs.filter((q) => q.caseId),
          (q) => q.caseId,
        ),
      ).map((group) => group.length);
      assert.ok(counts.includes(1) && counts.includes(2));
      for (const [i, q] of qs.entries()) {
        assert.deepEqual([...run.orders[i]].sort(), [...(q.o ?? []).keys()]);
        if (q.kind === "multi") {
          assert.ok(correct(q, [...q.a].reverse()));
          assert.ok(!correct(q, q.a.slice(1)));
          assert.ok(!correct(q, run.orders[i]));
        }
      }
      assert.equal(remaining(run, 100), 5400);
      assert.equal(remaining(run, 3600100), 1800);
      assert.equal(remaining(run, 5400099), 1);
      assert.equal(remaining(run, 5400100), 0);
      for (const q of qs) run.answers[q.id] = q.accept?.[0] ?? q.a;
      checkKinds(qs);
      assert.equal(qs.filter((q) => q.topic).length, 1);
      assert.equal(score(JSON.parse(JSON.stringify(run)), bank), 67);
      for (const q of qs.filter((q) => q.hint))
        run.answers[q.id] = "Một đoạn văn bản";
      assert.equal(score(run, bank), 67);
      const next = paper(bank, n + 1, [run]);
      assert.equal(
        next.filter((id) => !bank[id].days && ids.includes(id)).length,
        0,
      );
    }
  });
}

for (const track of [1, 2, 3, 4, "level2"])
  test("All phase ratios on track " + track, () => {
    const { bank } = catalog(track);
    for (let ratio = 0; ratio <= 100; ratio += 5)
      for (let n = 0; n < 10; n++) {
        const ids = paper(bank, n, [], ratio),
          qs = ids.map((i) => bank[i]);
        assert.equal(ids.length, 85);
        assert.equal(new Set(ids).size, 85);
        assert.equal(
          qs.filter((q) => q.day <= 15).length,
          ratio === 50 ? 43 - (n % 2) : Math.round((85 * ratio) / 100),
        );
        checkKinds(qs);
        assert.deepEqual(
          [1, 2, 3].map((d) => qs.filter((q) => q.d === d).length),
          [21, 38, 26],
        );
      }
  });

test("access expiry, role isolation, reset, revocation and rate limit", async (t) => {
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const { randomBytes } = await import("node:crypto");
  const dir = fs.mkdtempSync(join(tmpdir(), "le-test-"));
  process.env.ACCESS_DIR = dir;
  process.env.ADMIN_PASSWORD = randomBytes(20).toString("hex");
  const a = await import("./access.mjs");
  const start = Date.now();
  let now = start;
  t.mock.method(Date, "now", () => now);
  const admin = a.login(process.env.ADMIN_PASSWORD, true);
  assert.ok(a.session(admin.token, true));
  assert.equal(a.session(admin.token), null);
  assert.equal(a.login("invalid", true), null);
  const forever = a.issue("forever"),
    fid = a.list()[0].id;
  const life = a.login(forever, false);
  assert.equal(life.expires, 0);
  assert.throws(() => a.issue("bad", 48));
  assert.throws(() => a.change(fid, true, -1));
  const key = a.issue("test", 12),
    id = a.list()[0].id;
  const first = a.login(key, false),
    second = a.login(key, false);
  assert.equal(first.expires, start + 43200000);
  assert.equal(a.session(first.token), null);
  assert.ok(a.session(second.token));
  assert.equal(a.session(second.token, true), null);
  for (let i = 0; i < 5; i++) assert.ok(a.allowLogin("test", true));
  assert.equal(a.allowLogin("test", true), false);
  now += 43200000;
  assert.equal(a.session(admin.token, true), null);
  assert.equal(a.session(second.token), null);
  assert.equal(a.login(key, false), null);
  assert.ok(a.allowLogin("test", true));
  assert.ok(a.change(id, true, 12));
  assert.equal(a.session(second.token), null);
  const next = a.login(key, false);
  assert.equal(next.expires, now + 43200000);
  assert.ok(a.change(id, false));
  assert.equal(a.session(next.token), null);
  assert.equal(a.login(key, false), null);
  now += 365 * 86400000;
  assert.ok(a.session(life.token));
  assert.ok(a.change(fid, true, 24));
  assert.equal(a.session(life.token).expires, now + 86400000);
  now += 86400000;
  assert.equal(a.session(life.token), null);
  assert.ok(a.change(fid, true, 0));
  assert.equal(a.session(life.token), null);
  const restored = a.login(forever, false);
  assert.equal(restored.expires, 0);
  a.change(fid, false);
  assert.equal(a.session(restored.token), null);
});

test("Level 2 · Track Data · sources, bank, wiki and exam coverage", () => {
  const { bank, titles, tips, sections } = catalog("level2");
  assert.equal(bank.length, 392);
  assert.equal(bank.filter((q) => q.hint).length, 112);
  assert.equal(bank.filter((q) => q.days).length, 48);
  assert.equal(new Set(bank.map((q) => q.q)).size, 392);
  assert.deepEqual(
    tips.map((t) => t.length),
    [14, 10],
  );
  for (const q of bank) {
    assert.ok(q.q && q.ex && titles[q.day - 1]);
    if (q.days)
      assert.ok(
        q.days[0] !== q.days[1] &&
          q.days.every((d) => titles[d - 1] && d > 15 === q.day > 15),
      );
    if (!q.hint) {
      assert.ok(validObjective(q));
    } else
      assert.ok(
        q.hint &&
          q.criteria.length === (q.caseId ? 1 : q.kind === "extended" ? 3 : 2),
      );
  }
  for (let day = 1; day <= 28; day++) {
    const missing = [15, 20, 25, 26].includes(day);
    assert.equal(!!titles[day - 1], !missing);
    if (missing) continue;
    const html = fs.readFileSync("data/wiki/level2/" + day + ".html", "utf8");
    assert.equal(html.match(/<h3>/g).length, sections[day - 1].length);
    assert.equal(bank.filter((q) => !q.kind && q.day === day).length, 12);
  }
  for (const phase of [1, 2]) {
    const html = fs.readFileSync(
      "data/wiki/Level-2-Phase-" + phase + "-Wiki.html",
      "utf8",
    );
    assert.equal(html.match(/<article id=/g).length, phase === 1 ? 14 : 10);
    assert.ok(!html.includes(".pdf") && !html.includes("undefined"));
  }
  for (let n = 0; n < 500; n++) {
    const ids = paper(bank, n),
      qs = ids.map((id) => bank[id]);
    assert.equal(new Set(qs.map((q) => q.day)).size, 24);
    assert.equal(qs.filter((q) => q.days).length, 22);
    assert.equal(remaining(create(ids, true, "level2", bank, 100), 100), 5400);
  }
});

test("Scenario prompts, marking guides and mixed exam positions", () => {
  const cases = new Set();
  for (const track of [1, 2, 3, 4, "level2"]) {
    const { bank } = catalog(track);
    const written = bank.filter((q) => q.caseId);
    assert.equal(written.length, 48);
    for (const q of written) {
      cases.add(q.caseId);
      assert.ok(
        q.context.length >= 365 &&
          !q.context.includes("?") &&
          q.q.endsWith("?") &&
          q.ex &&
          q.hint &&
          q.criteria[0],
        q.title,
      );
    }
    const positions = new Set();
    for (let n = 0; n < 100; n++)
      paper(bank, n).forEach((id, i) => {
        if (bank[id].caseId) positions.add(i);
      });
    assert.ok(positions.size > 80);
  }
  assert.equal(cases.size, 56);
});
