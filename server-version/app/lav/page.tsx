import type { Metadata } from "next";
import Wizard from "@/components/Wizard";

export const metadata: Metadata = { title: "Lav din gave" };

export default function Page() {
  return <Wizard />;
}
