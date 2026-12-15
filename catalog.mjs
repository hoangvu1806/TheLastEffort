import { readFileSync } from "node:fs";
import path from "node:path";
const data = (name) =>
  JSON.parse(
    readFileSync(path.join(process.cwd(), "data", name + ".json"), "utf8"),
  );
export function catalog(track) {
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
  const tips = data("tips");
  return {
    titles,
    sections,
    track,
    tips: [tips[0], tips[track]],
    bank: pool.map((q, id) => ({ ...q, id })),
  };
}
