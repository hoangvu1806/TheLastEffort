import { cookies } from "next/headers";
import { session, list } from "../../access.mjs";
import { Gate, Admin } from "../gate";
export const metadata = {
  title: "Quản lý key · Last Effort",
  robots: { index: false },
};
export default async function Page() {
  const row = session((await cookies()).get("le_admin")?.value, true);
  return row ? <Admin initial={list()} /> : <Gate admin dest="/admin" />;
}
