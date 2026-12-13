import type { Metadata } from "next";
import "./checkin.css";
import CheckIn from "@/components/CheckIn";
import { loadGift } from "@/lib/store";
import { toPublic } from "@/lib/server-utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const g = await loadGift((await params).id);
  return { title: g ? `${g.airline} · Online check-in` : "Check-in", robots: { index: false, follow: false } };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const g = await loadGift((await params).id);
  if (!g || !g.paid) {
    return (
      <div style={{ padding: "80px 24px", textAlign: "center", fontFamily: "Inter, sans-serif" }}>
        <h2 style={{ fontFamily: "DM Serif Display, serif" }}>Check-in er ikke åben endnu</h2>
        <p style={{ color: "#5d6678" }}>Prøv igen senere, eller kontakt den, der gav dig boardingpasset.</p>
      </div>
    );
  }
  return <CheckIn gift={toPublic(g)} />;
}
