import Client from "./client";
import { catalog } from "../catalog.mjs";
export default function Page() {
  return <Client {...catalog(3)} />;
}
