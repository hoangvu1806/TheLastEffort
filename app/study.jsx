import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { session } from "../access.mjs";
import { catalog } from "../catalog.mjs";
import Client from "./client";
import { Watch } from "./gate";
export default async function Study({ track }) {
  const row = session((await cookies()).get("le_session")?.value);
  if (!row) redirect("/verify?track=" + track);
  return (
    <>
      <Watch expires={row.expires} track={track} />
      <Client {...catalog(track)} />
    </>
  );
}
