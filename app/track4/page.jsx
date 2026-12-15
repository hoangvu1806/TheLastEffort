import Client from "../client";
import { catalog } from "../../catalog.mjs";
export const metadata = {
  title: "Track 4 · AI cho robot và hệ tự hành | Last Effort",
};
export default function Page() {
  return <Client {...catalog(4)} />;
}
