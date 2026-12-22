"use client";
import { useState, useEffect, useRef } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import {
  ChevronDown,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Search,
  BookOpen,
  Shuffle,
  Flag,
  X,
  Check,
  Clock3,
  RotateCcw,
  ArrowLeft,
  LockKeyhole,
  LayoutGrid,
} from "lucide-react";
import {
  EXAM_MINUTES,
  phaseCount,
  groupParts,
  correct as isCorrect,
  answered as hasAnswer,
  create,
  paper,
  remaining,
  score,
  shuffle,
} from "../engine.mjs";
import { SignOut } from "./gate";
import Tips from "./tips";
import "./tips.css";
import Landscape from "./landscape";
import Essay from "./essay";
import "./essay.css";
import { Fragment } from "react";

const subjects = [
  "",
  "Quản lý sản phẩm AI",
  "Hạ tầng và vận hành AI",
  "AI Agent nâng cao",
  "AI cho robot và hệ tự hành",
];
const tabs = ["Ôn tập", "Thi thử", "Lịch sử", "Mẹo thi"];
const pad = (n) => String(n).padStart(2, "0");
const time = (s) => pad(Math.floor(s / 60)) + ":" + pad(s % 60);
const norm = (s) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replaceAll("đ", "d");
function Modal({ title, close, children, wide = false }) {
  return (
    <Dialog.Root
      open
      onOpenChange={(v) => {
        if (!v) close();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="shade" />
        <Dialog.Content
          aria-describedby={undefined}
          className={"modal " + (wide ? "reader" : "")}
        >
          <div className="between">
            <Dialog.Title>{title}</Dialog.Title>
            <Dialog.Close className="icon" aria-label="Đóng">
              <X />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
function Wiki({ track, sections, day, title, close, start }) {
  const article = useRef(null);
  const [html, set] = useState("");
  useEffect(() => {
    const c = new AbortController();
    fetch(
      (track === "level2"
        ? "/level2/"
        : day > 15 && track !== 3
          ? "/t" + track + "/"
          : "/") +
        day +
        ".html",
      { signal: c.signal },
    )
      .then((r) => {
        if (!r.ok) throw Error();
        return r.text();
      })
      .then(set)
      .catch(() => {
        if (!c.signal.aborted) set("Không tải được bài. Hãy thử mở lại.");
      });
    return () => c.abort();
  }, [day, track]);
  return (
    <Modal title={"Wiki · Bài " + pad(day)} close={close} wide>
      <select
        aria-label="Mục lục bài học"
        defaultValue=""
        disabled={!html}
        onChange={(e) => {
          const target = article.current.querySelectorAll("h3")[e.target.value];
          if (target) target.scrollIntoView({ block: "start" });
          else article.current.scrollTop = 0;
        }}
      >
        <option value="">Mục lục · Về đầu bài</option>
        {sections[day - 1].map((s, i) => (
          <option key={i} value={i}>
            {s}
          </option>
        ))}
      </select>
      <article ref={article}>
        <h1>{title}</h1>
        <div dangerouslySetInnerHTML={{ __html: html || "Đang tải…" }} />
      </article>
      <div className="readerfoot">
        <button className="primary" onClick={start}>
          {start === close ? "Quay lại câu hỏi" : "Luyện bài này"}{" "}
          <ArrowRight />
        </button>
      </div>
    </Modal>
  );
}
function Clock({ run, finish }) {
  const [left, set] = useState(() => remaining(run));
  useEffect(() => {
    const tick = () => {
      const seconds = remaining(run);
      set(seconds);
      if (!seconds) finish();
    };
    tick();
    const t = setInterval(tick, 500);
    window.addEventListener("focus", tick);
    return () => {
      clearInterval(t);
      window.removeEventListener("focus", tick);
    };
  }, [run.end, finish]);
  return (
    <strong className={left < 300 ? "red" : ""}>
      <Clock3 /> {time(left)}
    </strong>
  );
}
export default function Client({ bank, titles, sections, track, tips }) {
  const dataLevel = track === "level2";
  const trackName = dataLevel ? "Level 2" : "Track " + track;
  const phaseName = dataLevel ? "Phase 2 · Data" : "Phase 2 · " + trackName;
  const key = track === 3 ? "last-effort-v1" : "last-effort-v1-t" + track;
  const [saved, save] = useState({
    known: {},
    log: [],
    active: null,
    serial: 0,
  });
  const [ready, init] = useState(false),
    [warning, warn] = useState(false);
  const [tab, go] = useState(0),
    [phase, select] = useState(track === 3 || dataLevel ? 0 : 1),
    [term, search] = useState("");
  const [review, inspect] = useState(null),
    [wiki, read] = useState(0),
    [confirm, ask] = useState(false),
    [tracks, toggle] = useState(false),
    [grid, expand] = useState(false);
  const [filter, filterBy] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    try {
      let raw = localStorage.getItem(key);
      if (raw) save(JSON.parse(raw));
    } catch {
      warn(true);
    }
    if (location.hash === "#meo-thi") {
      go(3);
      select(1);
      history.replaceState(null, "", location.pathname + location.search);
    }
    init(true);
  }, []);
  useEffect(() => {
    if (ready)
      try {
        localStorage.setItem(key, JSON.stringify(saved));
      } catch {
        warn(true);
      }
  }, [ready, saved]);
  useEffect(() => {
    function outside(e) {
      if (!box.current?.contains(e.target) || e.key === "Escape") toggle(false);
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", outside);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", outside);
    };
  }, []);
  const { known, active, log, serial } = saved;
  const ratio =
    Number.isInteger(saved.ratio) && saved.ratio >= 0 && saved.ratio <= 100
      ? saved.ratio
      : 50;
  const firstCount = phaseCount(ratio, serial);
  const changeRatio = (ratio) => save((prev) => ({ ...prev, ratio }));
  const run = review || active,
    id = run?.ids[run.index],
    q = bank[id];
  const has = (r, i) => hasAnswer(bank[i], r.answers[i]);
  const answered = run && run.ids.filter((i) => has(run, i)).length;
  const essays = run?.ids.filter((i) => bank[i].hint) || [];
  const mc = run?.ids.filter((i) => !bank[i].hint) || [];
  const pending = essays.filter((i) => has(run, i) && run.marks?.[i] == null);
  const needsWork = essays.filter((i) => run.marks?.[i] === false);
  const essayDone = essays.filter((i) => has(run, i)).length;
  function grade(value) {
    filterBy(false);
    const marks = { ...run.marks, [id]: value };
    const latest = log.find((r) => has(r, id));
    const knownNext =
      !review || latest?.start === run.start
        ? { ...known, [id]: value }
        : known;
    if (review) {
      inspect({ ...review, marks });
      save({
        ...saved,
        known: knownNext,
        log: log.map((r) => (r.start === run.start ? { ...r, marks } : r)),
      });
    } else update({ marks });
  }
  function edit(value) {
    const marks = { ...run.marks };
    delete marks[id];
    update({ answers: { ...run.answers, [id]: value }, marks });
  }
  const manual = q?.kind === "multi" || q?.kind === "blank";
  const checked = (r, i) => r.checked?.[i] === true;
  const locked =
    !!review ||
    (!run?.exam && (manual ? checked(run, id) : run?.answers[id] != null));
  function checkAnswer() {
    if (run.exam || review || !has(run, id)) return;
    save({
      ...saved,
      active: { ...run, checked: { ...run.checked, [id]: true } },
      known: { ...known, [id]: isCorrect(q, run.answers[id]) },
    });
  }
  const wrong = bank.filter((x) => known[x.id] === false).map((x) => x.id);
  const total = Object.keys(known).length;
  const close = () => read(0);
  function top() {
    window.scrollTo(0, 0);
    expand(false);
  }
  function home() {
    inspect(null);
    ask(false);
    go(0);
    top();
  }
  function begin(ids, label, exam = false) {
    if (!ready || !ids.length) return;
    close();
    inspect(null);
    filterBy(false);
    top();
    save({
      ...saved,
      active: create(exam ? ids : groupParts(ids, bank), exam, label),
      serial: serial + Number(exam),
    });
  }
  function lesson(day) {
    begin(
      shuffle(bank.filter((x) => x.day === day).map((x) => x.id)),
      "Bài " + pad(day),
    );
  }
  function finish() {
    if (!active) return;
    const done = {
      ...active,
      index: 0,
      done: Math.min(Date.now(), active.end || Infinity),
    };
    const knowledge = { ...known };
    for (const i of active.ids)
      if (has(active, i))
        knowledge[i] = bank[i].hint
          ? (active.marks?.[i] ?? "pending")
          : isCorrect(bank[i], active.answers[i]);
    save({
      ...saved,
      active: null,
      known: knowledge,
      log: [done, ...log].slice(0, 50),
    });
    ask(false);
    close();
    filterBy(false);
    inspect({ ...done, summary: true });
    top();
  }
  function update(changes) {
    if (review) inspect({ ...review, ...changes });
    else if (run.exam && !remaining(run)) finish();
    else save({ ...saved, active: { ...run, ...changes } });
  }
  function jump(index) {
    update({ index, summary: false });
    top();
  }
  function choose(value) {
    if (locked) return;
    if (q.kind === "multi") {
      const prev = run.answers[id] || [];
      value = prev.includes(value)
        ? prev.filter((v) => v !== value)
        : [...prev, value];
    }
    const answers = { ...run.answers, [id]: value };
    if (run.exam || manual) update({ answers });
    else
      save({
        ...saved,
        active: { ...run, answers },
        known: { ...known, [id]: isCorrect(q, value) },
      });
  }
  const missed = review
    ? run.ids.filter((i) =>
        bank[i].hint
          ? !has(run, i) || run.marks?.[i] === false
          : !isCorrect(bank[i], run.answers[i]),
      )
    : [];
  const visible =
    run?.ids
      .map((_, i) => i)
      .filter((i) => !review || !filter || missed.includes(run.ids[i])) || [];
  const scenarioIds = q?.caseId
    ? [...new Set(essays.map((i) => bank[i].caseId).filter(Boolean))]
    : [];
  const pos = visible.indexOf(run?.index);
  const count = run?.ids.length;
  const flagged = run?.flags.includes(id);
  const days = titles
    .map((title, i) => ({ title, day: i + 1 }))
    .filter(
      ({ day, title }) =>
        title &&
        (term.trim() || +(day > 15) === phase) &&
        norm(
          [
            "Bài",
            pad(day),
            title,
            ...sections[day - 1],
            ...bank.filter((q) => q.day === day).map((q) => q.q),
          ].join(" "),
        ).includes(norm(term.trim())),
    );
  const progress = (n, m) => (
    <div className="meter">
      <div style={{ width: (n / m) * 100 + "%" }} />
    </div>
  );
  return (
    <>
      {warning && (
        <div role="alert">Không thể lưu tiến độ trên trình duyệt này.</div>
      )}
      <header>
        <div className="wrap bar">
          <button
            className="brand"
            disabled={!!active?.exam}
            onClick={() => (active ? ask(true) : home())}
          >
            <svg viewBox="0 0 36 32" width="38" aria-hidden>
              <path
                fill="currentColor"
                d="M0 29 16 3h7L7 29zm11 0L25 6l11 23h-8l-4-9-6 9Z"
              />
            </svg>
            Last Effort
          </button>
          {!run ? (
            <>
              <nav>
                {tabs.map((t, i) => (
                  <button
                    key={t}
                    aria-current={tab === i ? "page" : undefined}
                    onClick={() => {
                      go(i);
                      top();
                    }}
                  >
                    {t}
                  </button>
                ))}
              </nav>
              <div className="track" ref={box}>
                <button
                  className="soft"
                  aria-expanded={tracks}
                  onClick={() => toggle(!tracks)}
                >
                  <span className="dot" />
                  {trackName} <ChevronDown />
                </button>
                {tracks && (
                  <div className="menu">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <button
                        key={i}
                        disabled={!subjects[i]}
                        onClick={() => {
                          toggle(false);
                          if (i !== track)
                            window.location.assign(
                              (i === 3 ? "/" : "/track" + i) +
                                (tab === 3 ? "#meo-thi" : ""),
                            );
                        }}
                      >
                        Track {i}
                        {i === track ? (
                          <Check />
                        ) : subjects[i] ? (
                          <small>
                            {["", "Sản phẩm", "Hạ tầng", "Agent", "Robot"][i]}
                          </small>
                        ) : (
                          <small>
                            <LockKeyhole /> Sắp có
                          </small>
                        )}
                      </button>
                    ))}
                    <button
                      onClick={() => {
                        toggle(false);
                        if (!dataLevel)
                          window.location.assign(
                            "/level2" + (tab === 3 ? "#meo-thi" : ""),
                          );
                      }}
                    >
                      Level 2{" "}
                      {dataLevel ? <Check /> : <small>Track Data</small>}
                    </button>
                    <SignOut />
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <div className="session">{run.label}</div>
              {review ? (
                <button className="soft" onClick={home}>
                  <ArrowLeft /> Ôn tập
                </button>
              ) : (
                <div className="row">
                  {run.exam && <Clock run={run} finish={finish} />}
                  <button className="primary" onClick={() => ask(true)}>
                    {run.exam ? "Nộp bài" : "Kết thúc"}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </header>
      <main className="wrap">
        {!run && tab === 3 ? (
          <Tips
            {...{ tips, track, titles, bank, begin, read, phase, select }}
          />
        ) : !run ? (
          <>
            <section className="hero">
              <Landscape />
              <div className="intro">
                <h1>
                  {tab === 0
                    ? "Ôn tập theo bài"
                    : tab === 1
                      ? `Thi thử ${trackName}`
                      : "Lịch sử làm bài"}
                </h1>
                <p>
                  {tab === 0
                    ? `${titles.filter(Boolean).length} bài học  ·  ${bank.length} câu hỏi  ·  2 giai đoạn`
                    : tab === 1
                      ? `67 câu chấm tự động  ·  18 tự luận  ·  ${EXAM_MINUTES} phút`
                      : log.length + " lượt gần nhất trên thiết bị này"}
                </p>
                <div className="row">
                  {tab === 0 ? (
                    <>
                      <button
                        className="primary"
                        onClick={() =>
                          begin(
                            shuffle(
                              bank.filter((x) => !x.caseId).map((x) => x.id),
                            ).slice(0, 10),
                            "Luyện ngẫu nhiên",
                          )
                        }
                      >
                        <Shuffle /> Luyện ngẫu nhiên
                      </button>
                      <button
                        className="white"
                        onClick={() =>
                          begin(
                            shuffle(
                              bank.filter((x) => x.days).map((x) => x.id),
                            ),
                            "Tình huống tổng hợp",
                          )
                        }
                      >
                        Luyện tình huống
                      </button>
                      {!!wrong.length && (
                        <button
                          className="white"
                          onClick={() => begin(shuffle(wrong), "Ôn câu sai")}
                        >
                          Ôn câu sai ({wrong.length})
                        </button>
                      )}
                    </>
                  ) : tab === 1 ? (
                    <button
                      className="primary"
                      onClick={() =>
                        begin(
                          paper(bank, serial, log, ratio),
                          `Thi thử ${trackName} · ${ratio}:${100 - ratio}`,
                          true,
                        )
                      }
                    >
                      Bắt đầu thi <ArrowRight />
                    </button>
                  ) : (
                    <button className="primary" onClick={() => go(0)}>
                      Tiếp tục ôn tập <ArrowRight />
                    </button>
                  )}
                </div>
              </div>
            </section>
            {tab === 0 ? (
              <>
                <section className="tools">
                  <div className="switch">
                    {["Phase 1", phaseName].map((p, i) => (
                      <button
                        key={i}
                        aria-pressed={!term.trim() && phase === i}
                        onClick={() => {
                          select(i);
                          search("");
                        }}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                  <label>
                    <Search />
                    <input
                      type="search"
                      placeholder="Tìm bài học…"
                      aria-label="Tìm ở cả hai phase"
                      value={term}
                      onChange={(e) => search(e.target.value)}
                    />
                  </label>
                </section>
                <div className="row special">
                  {[
                    ["multi", "Chọn nhiều"],
                    ["blank", "Điền khuyết"],
                    ["scenario", "Tự luận theo bộ"],
                  ].map(([kind, label]) => {
                    const subset = bank.filter(
                      (x) => x.kind === kind && Number(x.day > 15) === phase,
                    );
                    return (
                      <button
                        key={kind}
                        onClick={() =>
                          begin(
                            shuffle(subset.map((x) => x.id)),
                            label + " · Phase " + (phase + 1),
                          )
                        }
                      >
                        {label} · P{phase + 1} ·{" "}
                        {kind === "scenario"
                          ? subset.length / 3 + " bộ"
                          : subset.length}
                      </button>
                    );
                  })}
                  {!dataLevel && phase === 0 && !term.trim() && (
                    <button
                      onClick={() => {
                        const pool = shuffle(bank.filter((q) => q.foundation));
                        pool.sort(
                          (a, b) =>
                            Number(known[a.id] != null) -
                            Number(known[b.id] != null),
                        );
                        begin(
                          pool.slice(0, 10).map((q) => q.id),
                          "Phase 1 · Câu bổ sung",
                        );
                      }}
                    >
                      Luyện 10 câu bổ sung
                    </button>
                  )}
                  {track !== 3 && (
                    <a
                      className="wiki-full"
                      href={
                        dataLevel
                          ? `/Level-2-Phase-${phase + 1}-Wiki.html`
                          : `/Track-${track}-Wiki.html`
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Wiki {dataLevel ? "Phase " + (phase + 1) : trackName} ↗
                    </a>
                  )}
                  <button
                    onClick={() =>
                      begin(
                        shuffle(
                          bank
                            .filter((q) => q.hint && !q.caseId)
                            .map((q) => q.id),
                        ),
                        "Tự luận",
                      )
                    }
                  >
                    Tự luận lẻ ·{" "}
                    {bank.filter((q) => q.hint && !q.caseId).length}
                  </button>
                  {!dataLevel && (
                    <button
                      onClick={() =>
                        begin(
                          shuffle(bank.filter((q) => q.topic).map((q) => q.id)),
                          "Toán & Python",
                        )
                      }
                    >
                      Toán & Python · {bank.filter((q) => q.topic).length}
                    </button>
                  )}
                </div>
                {dataLevel && (
                  <p className="source-note">
                    Level 2 · Track Data · Chưa có slide bài{" "}
                    {term.trim()
                      ? "15, 20, 25, 26"
                      : phase
                        ? "20, 25, 26"
                        : "15"}
                    .
                  </p>
                )}
                <div className="between sectiontitle">
                  <h2>
                    {term.trim()
                      ? "Kết quả tìm kiếm"
                      : dataLevel
                        ? phase
                          ? "Thu thập và kiểm định dữ liệu"
                          : "Nền tảng gán nhãn dữ liệu"
                        : phase
                          ? subjects[track]
                          : "Kiến thức nền tảng"}{" "}
                    <small>{days.length} bài</small>
                  </h2>
                  <div className="row stats">
                    {progress(total, bank.length)}
                    {total}/{bank.length} câu đã làm
                  </div>
                </div>
                {days.map(({ day, title }) => {
                  const items = bank.filter((x) => x.day === day),
                    n = items.filter((x) => known[x.id] != null).length,
                    correct = items.filter((x) => known[x.id] === true).length;
                  return (
                    <div key={day} className="lesson">
                      <div
                        className={
                          "number " + (n === items.length ? "complete" : "")
                        }
                      >
                        {pad(day)}
                      </div>
                      <div className="title">
                        <button onClick={() => read(day)}>{title}</button>
                        <small>
                          {term.trim() && "Phase " + (day > 15 ? 2 : 1) + " · "}
                          {items.length} câu hỏi <span>·</span>{" "}
                          {n
                            ? correct + " đạt / " + n + " đã làm"
                            : "Chưa luyện"}
                        </small>
                      </div>
                      <div className="actions">
                        <button className="wiki" onClick={() => read(day)}>
                          <BookOpen />
                          Wiki
                        </button>
                        <button className="soft" onClick={() => lesson(day)}>
                          {n ? "Luyện lại" : "Luyện tập"} <ChevronRight />
                        </button>
                      </div>
                    </div>
                  );
                })}
                {!days.length && (
                  <p className="empty">
                    Không tìm thấy bài phù hợp. Thử tên chủ đề hoặc số bài.
                  </p>
                )}
              </>
            ) : tab === 1 ? (
              <section className="info">
                <h2>Tỷ lệ đề thi</h2>
                <div className="ratio">
                  <div className="between">
                    <b>Phase 1 · {ratio}%</b>
                    <b>Phase 2 · {100 - ratio}%</b>
                  </div>
                  <input
                    type="range"
                    aria-label="Tỷ lệ Phase 1"
                    aria-valuetext={
                      ratio + "% Phase 1, " + (100 - ratio) + "% Phase 2"
                    }
                    min="0"
                    max="100"
                    step="5"
                    value={ratio}
                    onChange={(e) => changeRatio(Number(e.target.value))}
                  />
                  <div className="row">
                    {[0, 25, 50, 75, 100].map((n) => (
                      <button
                        className="soft"
                        key={n}
                        aria-pressed={ratio === n}
                        onClick={() => changeRatio(n)}
                      >
                        {n}:{100 - n}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="between">
                  <b>Phase 1 · Kiến thức nền tảng</b>
                  <span>{firstCount} câu</span>
                </div>
                <div className="between">
                  <b>{phaseName}</b>
                  <span>{85 - firstCount} câu</span>
                </div>
                <p>
                  53 câu một đáp án, 7 câu chọn nhiều và 7 câu điền khuyết. Chọn
                  nhiều cần đúng và đủ tất cả phương án. Cuối đề có 6 tình
                  huống, mỗi tình huống gồm 3 câu tự luận liên tiếp. Mỗi câu có
                  ô trả lời và phần tự chấm riêng.{" "}
                  {ratio === 50
                    ? "Hai phase luân phiên nhận câu lẻ. Đề có 22 tình huống liên bài."
                    : "Tỷ lệ áp dụng cho cả 85 câu và được làm tròn đến câu gần nhất."}
                </p>
                <p>
                  Gợi ý phân bổ 35 phút cho 67 câu đầu, 50 phút cho tự luận và 5
                  phút rà soát. Đồng hồ chạy cả khi đóng trang. Hết giờ, bài tự
                  nộp. Phần chọn đáp án và điền khuyết được chấm tự động. Bạn tự
                  đối chiếu phần viết với đáp án và tiêu chí sau khi nộp.
                </p>
              </section>
            ) : (
              <section className="info">
                <h2>Kết quả đã lưu</h2>
                {!log.length && (
                  <p>
                    Hoàn thành một lượt ôn tập hoặc thi thử để xem điểm và lời
                    giải tại đây.
                  </p>
                )}
                {log.map((r) => (
                  <button
                    className="between history"
                    key={r.start}
                    onClick={() => {
                      inspect({ ...r, summary: true });
                      filterBy(false);
                      top();
                    }}
                  >
                    <div>
                      {r.label}
                      <small>{new Date(r.done).toLocaleString("vi-VN")}</small>
                    </div>
                    <b>
                      {r.ids.some((i) => bank[i].hint)
                        ? [
                            r.ids.some((i) => !bank[i].hint)
                              ? score(r, bank) +
                                "/" +
                                r.ids.filter((i) => !bank[i].hint).length +
                                " câu tự động"
                              : "",
                            r.ids.filter((i) => bank[i].hint && has(r, i))
                              .length + " bài viết",
                          ]
                            .filter(Boolean)
                            .join(" · ")
                        : score(r, bank) + "/" + r.ids.length}{" "}
                      <ChevronRight />
                    </b>
                  </button>
                ))}
              </section>
            )}
          </>
        ) : run.summary ? (
          <section className="summary info">
            <p>
              {run.label} · {time(Math.floor((run.done - run.start) / 1000))}
            </p>
            <h1>
              {mc.length
                ? score(run, bank) +
                  " / " +
                  mc.length +
                  " câu chấm tự động đúng"
                : "Tự luận"}
            </h1>
            {mc.length > 0 && (
              <p>
                {answered - essayDone - score(run, bank)} câu sai ·{" "}
                {mc.length - answered + essayDone} bỏ trống ·{" "}
                {Math.round((score(run, bank) / mc.length) * 100)}% chính xác
              </p>
            )}
            {[0, 1].map((p) => {
              const list = mc.filter((i) => +(bank[i].day > 15) === p);
              const correct = list.filter((i) =>
                isCorrect(bank[i], run.answers[i]),
              ).length;
              return list.length ? (
                <div className="between" key={p}>
                  Phase {p + 1}
                  {progress(correct, list.length)}
                  {correct}/{list.length} đúng
                </div>
              ) : null;
            })}
            {essays.length > 0 && (
              <div className="essaystats">
                <b>
                  Tự luận · Đã viết {essayDone}/{essays.length} câu
                </b>
                <p>
                  {essayDone - pending.length - needsWork.length} đạt ·{" "}
                  {needsWork.length} cần ôn · {pending.length} chưa tự chấm ·{" "}
                  {essays.length - essayDone} bỏ trống
                </p>
                <button
                  className="soft"
                  onClick={() => {
                    filterBy(false);
                    jump(run.ids.indexOf(pending[0] ?? essays[0]));
                  }}
                >
                  {pending.length ? "Tự chấm bài" : "Xem đáp án tự luận"}
                </button>
              </div>
            )}
            <div className="row">
              <button
                className="primary"
                onClick={() => {
                  filterBy(false);
                  jump(0);
                }}
              >
                Xem lời giải <ArrowRight />
              </button>
              {!!missed.length && (
                <button
                  className="soft"
                  onClick={() => begin(shuffle(missed), "Luyện lại câu sai")}
                >
                  <RotateCcw /> Luyện lại {missed.length} câu
                </button>
              )}
            </div>
          </section>
        ) : (
          <section className="quiz">
            <div className="question">
              <div className="between">
                <small>
                  {" "}
                  Câu {run.index + 1} / {count}
                  {q.kind === "extended"
                    ? " · Tự luận dài"
                    : q.hint
                      ? " · Tự luận"
                      : q.kind === "multi"
                        ? " · Chọn nhiều"
                        : q.kind === "blank"
                          ? " · Điền khuyết"
                          : ""}
                  {!run.exam &&
                    !q.hint &&
                    (q.days
                      ? " · Tổng hợp"
                      : q.topic
                        ? " · " + q.topic
                        : ` · Bài ${pad(q.day)} · ${["", "Dễ", "Vừa", "Khó"][q.d]}`)}
                </small>
                <div className="row">
                  {(!run.exam || review) && !q.topic && (
                    <button className="wiki" onClick={() => read(q.day)}>
                      <BookOpen /> Wiki
                    </button>
                  )}
                  {!review && (
                    <button
                      className={"icon " + (flagged ? "marked" : "")}
                      aria-pressed={flagged}
                      aria-label="Đánh dấu"
                      onClick={() =>
                        update({
                          flags: flagged
                            ? run.flags.filter((i) => i !== id)
                            : [...run.flags, id],
                        })
                      }
                    >
                      <Flag />
                    </button>
                  )}
                  <button
                    className="icon mobile"
                    aria-label="Danh sách câu"
                    onClick={() => expand(!grid)}
                  >
                    <LayoutGrid />
                  </button>
                </div>
              </div>
              {q.caseId && (
                <section className="scenario" aria-label="Bối cảnh chung">
                  <small>
                    Tình huống {scenarioIds.indexOf(q.caseId) + 1}/
                    {scenarioIds.length}
                  </small>
                  <h3>{q.title}</h3>
                  {q.context.split("\n\n").map((p) => (
                    <p key={p}>{p}</p>
                  ))}
                  <nav aria-label="Các ý trong tình huống">
                    {visible
                      .filter((i) => bank[run.ids[i]].caseId === q.caseId)
                      .map((i) => {
                        const child = run.ids[i];
                        return (
                          <button
                            key={child}
                            aria-current={i === run.index ? "step" : undefined}
                            onClick={() => jump(i)}
                          >
                            Ý {bank[child].part}
                            {has(run, child) && <Check aria-label="Đã viết" />}
                          </button>
                        );
                      })}
                  </nav>
                </section>
              )}
              <h2>{q.q}</h2>
              {q.kind === "multi" && (
                <p className="answer-note">
                  Chọn tất cả phương án đúng. Chọn thiếu hoặc thừa đều không
                  được điểm.
                </p>
              )}
              {q.kind === "blank" ? (
                <div className="blank-box">
                  <input
                    key={id}
                    type="text"
                    aria-label="Câu trả lời điền khuyết"
                    spellCheck={false}
                    autoComplete="off"
                    maxLength={120}
                    placeholder="Nhập đáp án…"
                    value={run.answers[id] ?? ""}
                    readOnly={locked}
                    onChange={(e) => choose(e.target.value)}
                  />
                  {locked && (
                    <p>
                      Đáp án mẫu <b>{q.accept[0]}</b>
                    </p>
                  )}
                </div>
              ) : q.hint ? (
                <Essay
                  key={id}
                  q={q}
                  run={run}
                  review={review}
                  onEdit={edit}
                  onGrade={grade}
                />
              ) : (
                run.orders[run.index].map((v, i) => {
                  const selected =
                    q.kind === "multi"
                      ? (run.answers[id]?.includes(v) ?? false)
                      : run.answers[id] === v;
                  const right =
                    q.kind === "multi" ? q.a.includes(v) : q.a === v;
                  return (
                    <button
                      key={id + "-" + v}
                      disabled={!!locked}
                      aria-pressed={selected}
                      className={
                        "option " +
                        (locked && right
                          ? "correct"
                          : selected
                            ? locked
                              ? "incorrect"
                              : "picked"
                            : "")
                      }
                      onClick={() => choose(v)}
                    >
                      <b>{"ABCD"[i]}</b>
                      <span>{q.o[v]}</span>
                      {locked && right ? (
                        <Check />
                      ) : selected && locked ? (
                        <X />
                      ) : null}
                    </button>
                  );
                })
              )}
              {manual && !run.exam && !locked && (
                <button
                  className="primary verify-answer"
                  disabled={!has(run, id)}
                  onClick={checkAnswer}
                >
                  Kiểm tra đáp án
                </button>
              )}
              {!q.hint && locked && (
                <div className="explain">
                  <b>
                    {!has(run, id)
                      ? "Bỏ trống"
                      : isCorrect(q, run.answers[id])
                        ? "Chính xác"
                        : "Chưa đúng"}
                  </b>
                  <p>{q.ex}</p>
                  <div className="related">
                    {(q.topic ? [] : q.days || [q.day]).map((day) => (
                      <button
                        className="wiki"
                        key={day}
                        onClick={() => read(day)}
                      >
                        <BookOpen /> Bài {pad(day)}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <div className="between foot">
                <button
                  className="soft"
                  disabled={pos === 0}
                  onClick={() => jump(visible[pos - 1])}
                >
                  <ChevronLeft /> Câu trước
                </button>
                {pos < visible.length - 1 ? (
                  <button
                    className="primary"
                    onClick={() => jump(visible[pos + 1])}
                  >
                    Câu tiếp <ChevronRight />
                  </button>
                ) : (
                  <button
                    className="primary"
                    onClick={() =>
                      review ? update({ summary: true }) : ask(true)
                    }
                  >
                    {review ? "Kết quả" : run.exam ? "Nộp bài" : "Kết thúc"}
                  </button>
                )}
              </div>
            </div>
            <aside className={grid ? "open" : ""}>
              <div className="between">
                <b>{review ? "Xem lại" : answered + "/" + count + " đã làm"}</b>
                {review ? (
                  <button onClick={() => update({ summary: true })}>
                    Kết quả
                  </button>
                ) : (
                  <small>
                    <Flag /> {run.flags.length}
                  </small>
                )}
                <button
                  className="mobile icon"
                  aria-label="Đóng danh sách"
                  onClick={() => expand(false)}
                >
                  <X />
                </button>
              </div>
              {review && !!missed.length && (
                <button
                  className="soft"
                  onClick={() => {
                    filterBy(!filter);
                    jump(filter ? 0 : run.ids.indexOf(missed[0]));
                  }}
                >
                  {filter
                    ? "Hiện tất cả"
                    : "Sai và bỏ trống (" + missed.length + ")"}
                </button>
              )}
              <div className="grid">
                {visible.map((i) => {
                  const x = run.ids[i],
                    a = run.answers[x];
                  return (
                    <Fragment key={x}>
                      {run.exam &&
                        bank[x].hint &&
                        i === run.ids.findIndex((j) => bank[j].hint) && (
                          <div className="essayline">Tự luận</div>
                        )}
                      <button
                        className={
                          (!has(run, x)
                            ? ""
                            : bank[x].hint
                              ? run.marks?.[x] == null
                                ? "answered"
                                : run.marks[x]
                                  ? "correct"
                                  : "incorrect"
                              : review ||
                                  (!run.exam &&
                                    (!bank[x].kind || checked(run, x)))
                                ? isCorrect(bank[x], a)
                                  ? "correct"
                                  : "incorrect"
                                : "answered") +
                          (run.flags.includes(x) ? " flag" : "")
                        }
                        aria-current={i === run.index ? "step" : undefined}
                        onClick={() => jump(i)}
                      >
                        {i + 1}
                      </button>
                    </Fragment>
                  );
                })}
              </div>
            </aside>
          </section>
        )}
      </main>
      {wiki > 0 && (
        <Wiki
          track={track}
          sections={sections}
          day={wiki}
          title={titles[wiki - 1]}
          close={close}
          start={run ? close : () => lesson(wiki)}
        />
      )}
      {confirm && (
        <Modal
          title={run.exam ? "Nộp bài thi?" : "Kết thúc luyện tập?"}
          close={() => ask(false)}
        >
          <p>
            Đã trả lời {answered}/{count} câu.{" "}
            {count - answered > 0
              ? "Còn " + (count - answered) + " câu bỏ trống. "
              : ""}
            {run.flags.length
              ? "Có " + run.flags.length + " câu đánh dấu."
              : ""}
          </p>
          <div className="row">
            <button className="soft" onClick={() => ask(false)}>
              Làm tiếp
            </button>
            <button className="primary" onClick={finish}>
              {run.exam ? "Nộp bài" : "Xem kết quả"}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
