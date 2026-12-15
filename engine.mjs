export function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function phaseCount(percent, serial) {
  if (!Number.isInteger(percent) || percent < 0 || percent > 100)
    throw new RangeError("Tỷ lệ không hợp lệ");
  return percent === 50 ? 43 - (serial % 2) : Math.round((85 * percent) / 100);
}
export function paper(bank, serial, log = [], percent = 50) {
  const ids = [];
  const written = [];
  const hasMath = bank.some((q) => q.topic);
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
  if (percent !== 50) {
    const target = phaseCount(percent, serial);
    // Round cumulative quotas, so rounding each stratum cannot change the total.
    let allocated = 0;
    function split(size) {
      const first =
        Math.round(((allocated + size) * target) / 85) -
        Math.round((allocated * target) / 85);
      allocated += size;
      return [first, size - first];
    }
    const mediumEssay = split(2),
      hardEssay = split(3),
      easy = split(21),
      medium = split(36),
      hard = split(23);
    for (const phase of [0, 1]) {
      const pool = bank.filter((q) => Number(q.day > 15) === phase);
      const mathEssay =
        hasMath && !phase && serial % 2 === 1 && hardEssay[phase] > 0;
      const mathMC = hasMath && !phase && !mathEssay && medium[phase] > 0;
      if (mathEssay || mathMC)
        (mathEssay ? written : ids).push(
          ...draw(
            pool.filter((q) => q.topic && !!q.hint === mathEssay),
            1,
          ),
        );
      for (const [level, n] of [
        [2, mediumEssay[phase]],
        [3, hardEssay[phase] - Number(mathEssay)],
      ]) {
        written.push(
          ...draw(
            pool.filter((q) => q.hint && !q.topic && q.d === level),
            n,
          ),
        );
      }
      for (const [level, count, desired] of [
        [1, easy[phase], 0],
        [2, medium[phase] - Number(mathMC), 12],
        [3, hard[phase], 10],
      ]) {
        const group = pool.filter((q) => !q.hint && !q.topic && q.d === level);
        const cases = group.filter((q) => q.days);
        const n = Math.min(
          cases.length,
          count,
          Math.round((desired * (phase ? 85 - target : target)) / 85),
        );
        ids.push(
          ...draw(cases, n),
          ...draw(
            group.filter((q) => !q.days),
            count - n,
          ),
        );
      }
    }
    return [...shuffle(ids), ...shuffle(written)];
  }
  for (let phase = 0; phase < 2; phase++) {
    const pool = bank.filter((q) => +(q.day > 15) === phase);
    const singles = pool.filter((q) => !q.days && !q.hint && !q.topic);
    const mathMC = hasMath && phase === 0 && serial % 2 === 0;
    const mathEssay = hasMath && phase === 0 && !mathMC;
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
export const EXAM_MINUTES = 90;

export function create(ids, exam, label, now = Date.now()) {
  return {
    ids,
    exam,
    label,
    start: now,
    end: exam ? now + EXAM_MINUTES * 60_000 : 0,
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
