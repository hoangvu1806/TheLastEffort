import { cookies } from "next/headers";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { session } from "../../access.mjs";
export async function GET(req, { params }) {
  const path = (await params).wiki.join("/");
  if (
    !/^(?:Level-2-Phase-[12]-Wiki|Track-[124]-Wiki|(?:(?:level2|t[124])\/)?(?:[1-9]|1\d|2[0-8]))\.html$/.test(
      path,
    )
  )
    return new Response(null, { status: 404 });
  const headers = {
    "Cache-Control": "private, no-store",
    "Content-Type": "text/html; charset=utf-8",
  };
  if (!session((await cookies()).get("le_session")?.value))
    return new Response(null, { status: 401, headers });
  try {
    return new Response(
      await readFile(join(process.cwd(), "data", "wiki", path)),
      { headers },
    );
  } catch {
    return new Response(null, { status: 404 });
  }
}
