import Client from "../client";
import { catalog } from "../../catalog.mjs";
export const metadata = { title: "Track 2 · Hạ tầng AI | Last Effort" };
export default function Page() {
  return <Client {...catalog(2)} />;
}
