import { useState } from "react";
import { BookOpen, ChevronDown, ArrowRight, Search } from "lucide-react";
import { EXAM_MINUTES, shuffle } from "../engine.mjs";

const normalize = (s) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replaceAll("đ", "d")
    .trim();

export default function Tips({
  tips,
  track,
  titles,
  bank,
  begin,
  read,
  phase,
  select,
}) {
  const [query, setQuery] = useState("");
  const [opened, open] = useState(undefined);
  const items = tips[phase].filter((t) =>
    normalize(
      [
        t.title,
        t.rule,
        t.quiz,
        t.answer,
        t.math ? "Toán Python" : titles[t.day - 1],
      ].join(" "),
    ).includes(normalize(query)),
  );
  function reset(s) {
    setQuery(s);
    open(undefined);
  }
  function practice(t) {
    const matches = bank.filter((q) =>
      t.math
        ? t.topics.includes(q.topic) &&
          (t.day === q.day || q.topic === "Bayes" || q.topic === "Ma trận")
        : q.day === t.day && !q.topic && q.d >= 2,
    );
    begin(
      shuffle(matches.map((q) => q.id)).slice(0, 5),
      t.math ? "Vận dụng · " + t.title : "Vận dụng · Bài " + t.day,
    );
  }
  return (
    <section className="tips">
      <h1>Mẹo làm bài</h1>
      <p className="pace">
        Gợi ý chia {EXAM_MINUTES} phút <b>35′ chọn và điền</b>
        <b>50′ tự luận</b>
        <b>5′ rà soát</b>
      </p>
      <div className="tools">
        <div className="switch">
          {[
            "Phase 1",
            track === "level2" ? "Phase 2 · Data" : "Phase 2 · Track " + track,
          ].map((s, i) => (
            <button
              key={i}
              aria-pressed={phase === i}
              onClick={() => {
                select(i);
                reset("");
              }}
            >
              {s}
            </button>
          ))}
        </div>
        <label>
          <Search />
          <input
            type="search"
            aria-label="Tìm mẹo trong phase"
            placeholder="Tìm mẹo theo từ khóa…"
            value={query}
            onChange={(e) => reset(e.target.value)}
          />
        </label>
      </div>
      <div className="tipcount" role="status">
        {items.length} mẹo ·{" "}
        {track === "level2"
          ? "Level 2 · Data"
          : phase
            ? "Track " + track
            : "Kiến thức nền tảng"}
      </div>
      {!items.length && (
        <p>
          Thử một từ khóa ngắn hơn hoặc đổi phase.{" "}
          <button className="wiki" onClick={() => reset("")}>
            Xóa tìm kiếm
          </button>
        </p>
      )}
      {items.map((t, i) => {
        const expanded = opened === undefined ? i === 0 : opened === t.title;
        return (
          <section className="tip" key={t.title}>
            <h2>
              <button
                aria-expanded={expanded}
                onClick={(e) => {
                  const y = e.currentTarget.getBoundingClientRect().top;
                  const el = e.currentTarget;
                  open(expanded ? null : t.title);
                  if (!expanded)
                    requestAnimationFrame(() => {
                      if (el.isConnected)
                        window.scrollBy(
                          0,
                          el.getBoundingClientRect().top -
                            Math.min(y, window.innerHeight * 0.32),
                        );
                    });
                }}
              >
                <span>
                  {t.math
                    ? "Toán & Python"
                    : "Bài " + String(t.day).padStart(2, "0")}
                </span>
                {t.title}
                <ChevronDown />
              </button>
            </h2>
            {expanded && (
              <div className="tipbody">
                <p>{t.rule}</p>
                <div className="try">
                  <b>Thử nhanh</b>
                  <p>{t.quiz}</p>
                  <details>
                    <summary>Xem lời giải</summary>
                    <p>{t.answer}</p>
                  </details>
                </div>
                <div className="row">
                  <button className="soft" onClick={() => practice(t)}>
                    {t.math ? "Luyện Toán & Python" : "Luyện bài " + t.day}
                    <ArrowRight />
                  </button>
                  {!t.math && (
                    <button className="wiki" onClick={() => read(t.day)}>
                      <BookOpen />
                      Wiki bài {t.day}
                    </button>
                  )}
                </div>
              </div>
            )}
          </section>
        );
      })}
    </section>
  );
}
