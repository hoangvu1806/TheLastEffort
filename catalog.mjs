import { readFileSync } from "node:fs";
import path from "node:path";
const data = (name) =>
  JSON.parse(
    readFileSync(path.join(process.cwd(), "data", name + ".json"), "utf8"),
  );
// Append complete scenarios so earlier runs can still resolve their numeric IDs.
function written(group) {
  return data("written/" + group).flatMap(
    ({ day, title, context, parts }, index) =>
      parts.map((part, i) => ({
        ...part,
        day,
        kind: "scenario",
        caseId: group + "-" + index,
        title,
        context,
        part: i + 1,
        d: i === 0 ? 2 : 3,
      })),
  );
}
export function catalog(track) {
  if (track === "level2") {
    const lessons = data("level2"),
      titles = Array(28).fill(null),
      sections = Array(28).fill(null),
      tips = [[], []];
    const bank = [];
    for (const {
      day,
      title,
      parts,
      rule,
      quiz,
      answer,
      bank: items,
    } of lessons) {
      titles[day - 1] = title;
      sections[day - 1] = parts
        .map(([heading], i) => day + "." + (i + 1) + " · " + heading)
        .concat("Tự kiểm và vận dụng");
      tips[Number(day > 15)].push({ day, title, rule, quiz, answer });
      bank.push(...items);
    }
    bank.push(
      ...data("exam/level2a"),
      ...data("exam/level2b"),
      ...written("level2a"),
      ...written("level2b"),
      ...data("multi/level2a"),
      ...data("multi/level2b"),
    );
    return {
      track,
      titles,
      sections,
      tips,
      bank: bank.map((q, id) => ({ ...q, id })),
    };
  }
  if (![1, 2, 3, 4].includes(track)) throw new Error("Track chưa mở");
  const titles = data("titles"),
    sections = data("sections");
  const end = track === 3 ? 28 : 15;
  const pool = Array.from({ length: end }, (_, i) =>
    data("day" + (i + 1)).map((q) => ({ ...q, day: i + 1 })),
  ).flat();
  for (const name of ["cases", "extension", "short"])
    pool.push(...data(name).filter((q) => q.day <= end));
  if (track !== 3) {
    for (const { day, title, parts } of data("t" + track + "/wiki")) {
      titles[day - 1] = title;
      sections[day - 1] = parts
        .map(([name], i) => day + "." + (i + 1) + " · " + name)
        .concat(["Tự kiểm và vận dụng"]);
    }
    pool.push(...data("t" + track + "/bank"));
  }
  // Keep the existing offsets for saved exams on every track.
  pool.push(...data("foundation").map((q) => ({ ...q, foundation: true })));
  pool.push(
    ...data("exam/common"),
    ...data("exam/t" + track),
    ...written("common"),
    ...written("t" + track),
    ...data("multi/common"),
    ...data("multi/t" + track),
  );
  const tips = data("tips");
  return {
    titles,
    sections,
    track,
    tips: [tips[0], tips[track]],
    bank: pool.map((q, id) => ({ ...q, id })),
  };
}
