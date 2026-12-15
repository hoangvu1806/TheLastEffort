export function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function paper(bank, serial, log = []) {
  const ids = [];
  const written = [];
  const seen = new Map();
  log
    .filter((r) => r.exam)
    .forEach((r, index) =>
      r.ids.forEach((id) => {
        if (!seen.has(id)) seen.set(id, index);
      }),
    );
  function draw(pool, n) {
    if (pool.length < n) throw new Error("Không đủ câu hỏi trong nhóm");
    const age = (q) => seen.get(q.id) ?? Infinity;
    return shuffle(pool)
      .sort((a, b) => age(b) - age(a))
      .slice(0, n)
      .map((q) => q.id);
  }
  for (let phase = 0; phase < 2; phase++) {
    const pool = bank.filter((q) => +(q.day > 15) === phase);
    const singles = pool.filter((q) => !q.days && !q.hint && !q.topic);
    const mathMC = phase === 0 && serial % 2 === 0;
    const mathEssay = phase === 0 && !mathMC;
    if (mathMC)
      ids.push(
        ...draw(
          pool.filter((q) => q.topic && !q.hint),
          1,
        ),
      );
    if (mathEssay)
      written.push(
        ...draw(
          pool.filter((q) => q.topic && q.hint),
          1,
        ),
      );
    written.push(
      ...draw(
        pool.filter((q) => q.hint && q.d === 2),
        1,
      ),
    );
    written.push(
      ...draw(
        pool.filter((q) => q.hint && !q.topic && q.d === 3),
        (serial % 2 === phase ? 2 : 1) - Number(mathEssay),
      ),
    );
    const days = shuffle([...new Set(singles.map((q) => q.day))]);
    let cursor = 0;
    for (const [level, count] of [
      [1, 10 + phase],
      [2, 13 - 2 * phase - Number(mathMC)],
      [3, 6 + phase],
    ]) {
      for (let i = 0; i < count; i++) {
        const day = days[cursor++ % days.length];
        const candidates = singles.filter(
          (q) => q.day === day && q.d === level && !ids.includes(q.id),
        );
        ids.push(...draw(candidates, 1));
      }
    }
    // Draw by difficulty across topics, preserving the phase quota.
    for (const [level, count] of [
      [2, 6],
      [3, 5],
    ]) {
      ids.push(
        ...draw(
          pool.filter((q) => q.days && q.d === level),
          count,
        ),
      );
    }
  }
  return [...shuffle(ids), ...shuffle(written)];
}
export function create(ids, exam, label, now = Date.now()) {
  return {
    ids,
    exam,
    label,
    start: now,
    end: exam ? now + 3600000 : 0,
    index: 0,
    orders: ids.map(() => shuffle([0, 1, 2, 3])),
    answers: {},
    marks: {},
    flags: [],
  };
}
export function score(run, bank) {
  return run.ids.filter(
    (id) => !bank[id].hint && run.answers[id] === bank[id].a,
  ).length;
}
export function remaining(run, now = Date.now()) {
  return Math.max(0, Math.ceil((run.end - now) / 1000));
}
