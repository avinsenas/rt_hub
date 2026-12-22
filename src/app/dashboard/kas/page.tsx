import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { computeKasSummary, readKasDb } from "@/lib/kas";
import { DashboardShell } from "@/components/DashboardShell";
import { KasManager } from "@/components/KasManager";

export default async function KasPage() {
  const user = await getSession();
  if (!user) {
    redirect("/login");
  }

  const isManager =
    user.role === "ketua_rt" ||
    user.role === "bendahara" ||
    user.role === "sekretaris";

  const db = await readKasDb();
  const summary = computeKasSummary(db);

  return (
    <DashboardShell user={user}>
      <KasManager
        transactions={db.transactions}
        dues={db.dues}
        summary={summary}
        isManager={isManager}
        userUnit={user.unit}
      />
    </DashboardShell>
  );
}
