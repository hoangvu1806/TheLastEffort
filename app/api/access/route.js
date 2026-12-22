import { isIP } from "node:net";
import { NextResponse } from "next/server";
import {
  session,
  logout,
  login,
  allowLogin,
  configured,
  durations,
  issue,
  list,
  change,
} from "../../../access.mjs";
const reply = (data, status = 200) =>
  NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
const fail = (error, status = 400) => reply({ error }, status);
const name = (admin) => (admin ? "le_admin" : "le_session");
const cookie = (req, admin) => req.cookies.get(name(admin))?.value;
const denied = () => fail("Phiên đã hết hạn. Vui lòng xác minh lại.", 401);
export function GET(req) {
  const admin = req.nextUrl.searchParams.get("role") === "admin";
  const row = session(cookie(req, admin), admin);
  if (!row) return denied();
  return reply(admin ? { ...row, keys: list() } : row);
}
export async function POST(req) {
  const origin = req.headers.get("origin");
  const local = "http://" + req.headers.get("host");
  const allowed = process.env.APP_ORIGIN;
  if (
    !origin ||
    (allowed
      ? origin !== allowed
      : !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(local) ||
        origin !== local) ||
    req.headers.get("content-type") !== "application/json" ||
    req.headers.get("x-last-effort") !== "1"
  )
    return fail("Tên miền chưa được cấu hình đúng.", 403);
  const length = Number(req.headers.get("content-length"));
  if (!length || length > 2048) return fail("Yêu cầu không hợp lệ.", 413);
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return fail("Dữ liệu không hợp lệ.");
  const { action, value, id, label } = body,
    admin = body.admin === true;
  const token = cookie(req, admin);
  const opts = {
    httpOnly: true,
    secure: origin.startsWith("https://"),
    sameSite: "lax",
    path: "/",
  };
  if (action === "logout") {
    logout(token, admin);
    const r = reply({});
    r.cookies.set(name(admin), "", { ...opts, maxAge: 0 });
    return r;
  }
  if (!configured())
    return fail("Máy chủ chưa thiết lập mật khẩu quản trị.", 503);
  if (action === "login") {
    const header = req.headers.get("x-real-ip");
    const ip =
      process.env.TRUST_PROXY === "1" && isIP(header || "") ? header : "shared";
    if (!allowLogin(ip, admin))
      return fail("Quá nhiều lần thử. Vui lòng chờ một phút.", 429);
    if (typeof value !== "string" || !value.length)
      return fail("Vui lòng nhập thông tin xác minh.");
    const result = login(value, admin);
    if (!result)
      return fail(
        admin ? "Mật khẩu không đúng." : "Key không hợp lệ hoặc đã hết hạn.",
        401,
      );
    const r = reply({ expires: result.expires });
    r.cookies.set(name(admin), result.token, {
      ...opts,
      maxAge: admin ? 3600 : 86400 * 30,
    });
    return r;
  }
  if (!admin || !session(token, true)) return denied();
  const hours = body.hours === undefined ? 0 : body.hours;
  if (!durations.includes(hours))
    return fail("Chọn vĩnh viễn, 12 giờ hoặc 24 giờ.");
  if (action === "create" && typeof label === "string" && label.length <= 60)
    return reply({ key: issue(label.trim(), hours), keys: list() });
  if (
    (action === "reset" || action === "delete") &&
    Number.isSafeInteger(id) &&
    id > 0
  ) {
    if (!change(id, action === "reset", hours))
      return fail("Key không còn tồn tại.", 404);
    return reply({ keys: list() });
  }
  return fail("Thao tác không hợp lệ.");
}
