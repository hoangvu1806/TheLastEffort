import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { create, paper, score, remaining } from "./engine.mjs";
import { catalog } from "./catalog.mjs";
const original = catalog(3).bank;
for (const t of [1, 2, 3, 4]) {
  const { bank, titles, sections, tips } = catalog(t);
  test("Track " + t + " bank & wiki", () => {
    assert.equal(
      bank.length,
      t === 3 ? 567 : original.filter((q) => q.day <= 15).length + 156,
    );
    assert.equal(titles.length, 28);
    assert.deepEqual(
      bank.filter((q) => q.day <= 15).map((q) => q.q),
      original.filter((q) => q.day <= 15).map((q) => q.q),
    );
    assert.equal(bank.filter((q) => q.topic).length, 24);
    assert.equal(bank.filter((q) => q.day <= 15).length, 376);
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
      if (q.hint) assert.ok(q.criteria.length === 2 && q.ex && !q.o);
      else
        assert.ok(
          q.o.length === 4 && new Set(q.o).size === 4 && q.o[q.a] && q.ex,
        );
      if (q.days) assert.ok(new Set(q.days).size > 1);
    }
    for (let d = 1; d <= 28; d++) {
      const prefix = t !== 3 && d > 15 ? "t" + t + "/" : "";
      const html = fs.readFileSync("public/" + prefix + d + ".html", "utf8");
      assert.equal(html.match(/<h3>/g).length, sections[d - 1].length);
      assert.ok(html.length > 1800);
      if (prefix) {
        assert.equal(bank.filter((q) => q.day === d).length, 12);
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
      const run = create(ids, true, "test", 100);
      assert.equal(remaining(run, 100), 3600);
      assert.equal(remaining(run, 3600101), 0);
      for (const q of qs) run.answers[q.id] = q.a;
      assert.ok(qs.slice(0, 80).every((q) => q.o));
      assert.ok(qs.slice(80).every((q) => q.hint));
      assert.equal(qs.slice(80).filter((q) => q.d === 2).length, 2);
      assert.equal(qs.filter((q) => q.topic).length, 1);
      assert.equal(score(JSON.parse(JSON.stringify(run)), bank), 80);
      for (const q of qs.slice(80)) run.answers[q.id] = "Một đoạn văn bản";
      assert.equal(score(run, bank), 80);
      const next = paper(bank, n + 1, [run]);
      assert.equal(
        next.filter((id) => !bank[id].days && ids.includes(id)).length,
        0,
      );
    }
  });
}
