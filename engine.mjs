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
  // Round cumulative quotas once across the entire paper, including written questions.
  const target = phaseCount(percent, serial);
  let slots = 0;
  function split(size) {
    const first =
      Math.round(((slots + size) * target) / 85) -
      Math.round((slots * target) / 85);
    slots += size;
    return [first, size - first];
  }
  const multi = split(7),
    blank = split(7),
    extended = split(6),
    short = split(4);
  const easy = split(21),
    medium = split(20),
    hard = split(20);
  for (const phase of [0, 1]) {
    const pool = bank.filter((q) => Number(q.day > 15) === phase);
    for (const [kind, n] of [
      ["multi", multi[phase]],
      ["blank", blank[phase]],
      ["extended", extended[phase]],
    ]) {
      (kind === "extended" ? written : ids).push(
        ...draw(
          pool.filter((q) => q.kind === kind),
          n,
        ),
      );
    }
    const mathEssay =
      hasMath &&
      !phase &&
      serial % 2 === 1 &&
      short[phase] > 0 &&
      hard[phase] > 0;
    const mathMC = hasMath && !phase && !mathEssay && medium[phase] > 0;
    if (mathEssay || mathMC)
      (mathEssay ? written : ids).push(
        ...draw(
          pool.filter((q) => q.topic && !!q.hint === mathEssay),
          1,
        ),
      );
    written.push(
      ...draw(
        pool.filter((q) => q.hint && !q.kind && !q.topic && q.d === 2),
        short[phase] - Number(mathEssay),
      ),
    );
    const single = pool.filter((q) => !q.kind && !q.hint && !q.topic);
    const days = shuffle([...new Set(single.map((q) => q.day))]);
    let cursor = 0;
    for (const [level, total, caseQuota] of [
      [1, easy[phase], 0],
      [2, medium[phase] + Number(mathEssay) - Number(mathMC), 12],
      [3, hard[phase] - Number(mathEssay), 10],
    ]) {
      const group = single.filter((q) => q.d === level);
      const cases = group.filter((q) => q.days);
      const n = Math.min(
        cases.length,
        total,
        Math.round((caseQuota * (phase ? 85 - target : target)) / 85),
      );
      ids.push(...draw(cases, n));
      // Cycle through lessons for broad coverage, with a fallback for small pools.
      let remainingPool = group.filter((q) => !q.days);
      for (let i = n; i < total; i++) {
        const day = days[cursor++ % days.length];
        const candidates = remainingPool.filter((q) => q.day === day);
        const [id] = draw(candidates.length ? candidates : remainingPool, 1);
        ids.push(id);
        remainingPool = remainingPool.filter((q) => q.id !== id);
      }
    }
  }
  return [...shuffle(ids), ...shuffle(written)];
}
export function answered(q, value) {
  if (q.kind === "multi") return Array.isArray(value) && value.length > 0;
  if (q.hint || q.kind === "blank")
    return typeof value === "string" && !!value.trim();
  return Number.isInteger(value);
}
function normalizeBlank(s) {
  const text = s
    .trim()
    .toLowerCase()
    .normalize("NFKC")
    .replaceAll("−", "-")
    .replace(/\s+/g, " ");
  if (/^[+-]?\d+(?:[.,]\d+)?$/.test(text))
    return String(Number(text.replace(",", ".")));
  return text;
}
export function correct(q, value) {
  if (q.hint || !answered(q, value)) return false;
  if (q.kind === "multi")
    return value.length === q.a.length && q.a.every((v) => value.includes(v));
  if (q.kind === "blank")
    return q.accept.some((s) => normalizeBlank(s) === normalizeBlank(value));
  return q.a === value;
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
  return run.ids.filter((id) => correct(bank[id], run.answers[id])).length;
}
export function remaining(run, now = Date.now()) {
  return Math.max(0, Math.ceil((run.end - now) / 1000));
}
