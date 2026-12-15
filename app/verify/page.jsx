import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { session } from "../../access.mjs";
import { Gate } from "../gate";
export const metadata = { title: "Xác minh truy cập · Last Effort" };
export default async function Page({ searchParams }) {
  const track = Number((await searchParams).track);
  const dest = [1, 2, 4].includes(track) ? "/track" + track : "/";
  if (session((await cookies()).get("le_session")?.value)) redirect(dest);
  return <Gate dest={dest} />;
}
