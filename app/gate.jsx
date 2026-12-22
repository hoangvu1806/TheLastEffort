"use client";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Clock3,
  Copy,
  KeyRound,
  LogOut,
  RotateCcw,
  Trash2,
  Plus,
  Search,
  ExternalLink,
} from "lucide-react";
import Landscape from "./landscape";
import "./gate.css";

async function post(body) {
  const r = await fetch("/api/access", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Last-Effort": "1" },
    body: JSON.stringify(body),
  });
  const data = await r.json();
  if (!r.ok) throw Error(data.error || "Thao tác thất bại.");
  return data;
}
export function Watch({ track, expires }) {
  useEffect(() => {
    let active = true,
      timer;
    const check = async () => {
      clearTimeout(timer);
      try {
        const r = await fetch("/api/access", {
          cache: "no-store",
          signal: AbortSignal.timeout(8000),
        });
        if (!active) return;
        if (r.status === 401) {
          location.replace("/verify?track=" + track);
          return;
        }
        const data = await r.json();
        if (typeof data.expires === "number") expires = data.expires;
      } catch {
        if (active && expires && Date.now() >= expires) {
          location.replace("/verify?track=" + track);
          return;
        }
      }
      if (active)
        timer = setTimeout(
          check,
          Math.min(
            30000,
            Math.max(1000, expires ? expires - Date.now() : 30000),
          ),
        );
    };
    const refresh = () => {
      if (!document.hidden) check();
    };
    timer = setTimeout(
      check,
      Math.min(30000, Math.max(0, expires ? expires - Date.now() : 30000)),
    );
    window.addEventListener("pageshow", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      active = false;
      clearTimeout(timer);
      window.removeEventListener("pageshow", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [track, expires]);
  return null;
}
export function SignOut({ admin = false }) {
  return (
    <button
      className="soft"
      onClick={async () => {
        try {
          await post({ action: "logout", admin });
          location.replace(admin ? "/admin" : "/verify");
        } catch (e) {
          alert(e.message);
        }
      }}
    >
      <LogOut /> Đăng xuất
    </button>
  );
}
function Logo() {
  return (
    <div className="brand">
      <img width="36" height="36" src="/icon.svg" alt="" />
      Last Effort
    </div>
  );
}
export function Gate({ admin = false, dest }) {
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function enter(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await post({
        action: "login",
        admin,
        value: new FormData(e.currentTarget).get("value"),
      });
      location.replace(dest);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }
  return (
    <main className="wrap entry">
      <Logo />
      <section className="entrybox">
        <div className="panorama">
          <Landscape />
        </div>
        <form method="post" onSubmit={enter}>
          <h1>{admin ? "Quản trị viên" : "Vào phòng ôn thi"}</h1>
          <p>
            {admin
              ? "Đăng nhập để cấp và quản lý key truy cập."
              : "Nhập key do Hoàng Vũ cấp để mở bài học và đề thi thử."}
          </p>
          <label htmlFor="credential">
            <KeyRound />
            <input
              id="credential"
              required
              name="value"
              type="password"
              autoComplete={admin ? "current-password" : "off"}
              maxLength={256}
              placeholder={admin ? "Mật khẩu quản trị" : "Key truy cập"}
              aria-label={admin ? "Mật khẩu quản trị" : "Key truy cập"}
            />
          </label>
          {error && (
            <p className="gateerror" role="alert">
              {error}
            </p>
          )}
          <button className="primary" disabled={busy}>
            {busy
              ? "Đang xác minh…"
              : admin
                ? "Đăng nhập"
                : "Xác minh và tiếp tục"}
            <ArrowRight />
          </button>
          {!admin && (
            <>
              <small>
                <Clock3 />
                Mỗi key dùng cho một phiên trình duyệt.
              </small>
              <a
                href="https://www.facebook.com/hoangvu.nt1806/"
                target="_blank"
                rel="noopener noreferrer"
              >
                Liên hệ Hoàng Vũ để lấy key <ExternalLink />
              </a>
            </>
          )}
          {admin && <a href="/">Về trang ôn tập</a>}
        </form>
      </section>
    </main>
  );
}
const date = (t) =>
  new Date(t).toLocaleString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
const durationText = (hours) => (hours ? hours + " giờ" : "Vĩnh viễn");
function Duration({ id, value, onChange }) {
  return (
    <select
      className="duration"
      aria-label={id ? "Thời hạn key " + id : "Thời hạn key mới"}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
    >
      {[0, 12, 24].map((h) => (
        <option key={h} value={h}>
          {durationText(h)}
        </option>
      ))}
    </select>
  );
}
export function Admin({ initial }) {
  const [hours, setHours] = useState(0),
    [choices, setChoices] = useState({});
  const [keys, setKeys] = useState(initial),
    [fresh, setFresh] = useState(""),
    [search, find] = useState(""),
    [notice, tell] = useState(""),
    [busy, setBusy] = useState(false),
    [now, tick] = useState(null),
    [label, name] = useState("");
  useEffect(() => {
    tick(Date.now());
    const timer = setInterval(async () => {
      tick(Date.now());
      try {
        const r = await fetch("/api/access?role=admin", { cache: "no-store" });
        if (r.status === 401) location.reload();
        else if (r.ok) setKeys((await r.json()).keys);
      } catch {}
    }, 30000);
    return () => clearInterval(timer);
  }, []);
  async function act(action, k) {
    if (busy) return;
    const duration = k ? (choices[k.id] ?? 0) : hours;
    if (
      k &&
      !confirm(
        (action === "reset"
          ? `Đặt thời hạn ${durationText(duration)} cho `
          : "Xóa key và ngắt truy cập của ") +
          (k.label || "#" + k.id) +
          " (…" +
          k.suffix +
          ")?",
      )
    )
      return;
    setBusy(true);
    tell("");
    try {
      const data = await post({
        admin: true,
        action,
        id: k?.id,
        label,
        hours: duration,
      });
      setKeys(data.keys);
      tick(Date.now());
      if (data.key) {
        setFresh(data.key);
        name("");
        find("");
      } else {
        if (action === "delete" && fresh.endsWith(k.suffix)) setFresh("");
        tell(
          action === "reset"
            ? duration
              ? `Đã đặt lại ${duration} giờ kể từ bây giờ.`
              : "Key đã chuyển sang vĩnh viễn."
            : "Đã xóa key.",
        );
      }
    } catch (e) {
      tell(e.message);
    } finally {
      setBusy(false);
    }
  }
  const rows = keys.filter((k) =>
    (k.label + " " + k.suffix + " " + k.id)
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  );
  return (
    <main className="wrap keyadmin">
      <div className="between">
        <Logo />
        <SignOut admin />
      </div>
      <h1>Quản lý key</h1>
      <p>
        Mỗi key dùng cho một phiên trình duyệt. Key mới mặc định vĩnh viễn. Hạn
        12 hoặc 24 giờ tính từ lúc tạo hoặc đặt lại.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          act("create");
        }}
      >
        <label>
          <KeyRound />
          <input
            maxLength={60}
            placeholder="Tên người nhận hoặc ghi chú"
            aria-label="Tên người nhận"
            value={label}
            onChange={(e) => name(e.target.value)}
          />
        </label>
        <Duration value={hours} onChange={setHours} />
        <button className="primary" disabled={busy}>
          <Plus />
          Tạo key
        </button>
      </form>
      {fresh && (
        <section className="fresh">
          <b>Sao chép trước khi rời trang hoặc tạo key khác.</b>
          <div className="between">
            <code>{fresh}</code>
            <button
              className="white"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(fresh);
                  tell("Đã sao chép key.");
                } catch {
                  tell("Hãy chọn và sao chép key thủ công.");
                }
              }}
            >
              <Copy />
              Sao chép
            </button>
          </div>
        </section>
      )}
      <p role="status">{notice}</p>
      <div className="between keyfilter">
        <h2>Danh sách · {rows.length}</h2>
        <label>
          <Search />
          <input
            type="search"
            aria-label="Tìm key"
            placeholder="Tìm tên, ID, đuôi key…"
            value={search}
            onChange={(e) => find(e.target.value)}
          />
        </label>
      </div>
      {!rows.length && (
        <p>{keys.length ? "Không có key phù hợp." : "Chưa có key nào."}</p>
      )}
      {rows.map((k) => (
        <section key={k.id} className="between keyrow">
          <div>
            <b>
              #{k.id} {k.label || "Chưa đặt tên"}
            </b>{" "}
            <code>…{k.suffix}</code>
            <p
              className={
                k.expires !== 0 && now && now >= k.expires ? "gateerror" : ""
              }
            >
              {k.expires === 0 ? (
                "Vĩnh viễn"
              ) : (
                <>
                  {now && now >= k.expires ? "Đã hết hạn" : "Hết hạn lúc"}{" "}
                  {date(k.expires)} · GMT+7
                </>
              )}
            </p>
          </div>
          <div className="row">
            <Duration
              id={k.id}
              value={choices[k.id] ?? 0}
              onChange={(v) => setChoices({ ...choices, [k.id]: v })}
            />
            <button
              className="soft"
              disabled={busy}
              onClick={() => act("reset", k)}
            >
              <RotateCcw />
              Đặt lại
            </button>
            <button
              className="white gateerror"
              disabled={busy}
              onClick={() => act("delete", k)}
            >
              <Trash2 />
              Xóa
            </button>
          </div>
        </section>
      ))}
    </main>
  );
}
