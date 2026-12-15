import Client from "../client";
import { catalog } from "../../catalog.mjs";
export const metadata = {
  title: "Track 1 · Quản lý sản phẩm AI | Last Effort",
};
export default function Page() {
  return <Client {...catalog(1)} />;
}
