import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { readSupabaseResidents } from "@/lib/supabase-residents";
import { DashboardShell } from "@/components/DashboardShell";

export default async function WargaPage() {
  const user = await getSession();
  if (!user) redirect("/login");

  const isManager = ["ketua_rt", "bendahara", "sekretaris"].includes(user.role);
  const rows = await (isManager || user.unit ? readSupabaseResidents(isManager ? undefined : user.unit) : Promise.resolve([])).catch(() => null);
  const families = new Map<string, NonNullable<typeof rows>>();
  for (const row of rows ?? []) {
    const family = families.get(row.family_id);
    if (family) family.push(row);
    else families.set(row.family_id, [row]);
  }

  return (
    <DashboardShell user={user}>
      <section className="space-y-4 rounded-2xl bg-white p-5 text-slate-900">
        <h1 className="text-2xl font-bold">Data Warga</h1>
        <p className="text-sm text-slate-600">{isManager ? "Daftar keluarga dan anggota warga." : "Data anggota keluarga di unit Anda."}</p>
        {rows === null ? (
          <p role="alert" className="text-rose-700">Data warga belum dapat dimuat dari Supabase.</p>
        ) : families.size === 0 ? (
          <p>Belum ada data warga.</p>
        ) : (
          Array.from(families.values(), (members, index) => (
            <article key={members[0].family_id} className="rounded-xl border border-slate-200 p-4">
              <h2 className="font-semibold">Keluarga {index + 1} · {members[0].unit || "Unit belum diisi"}</h2>
              <ul className="mt-2 divide-y divide-slate-200 text-sm">
                {members.map((member, i) => (
                  <li key={i} className="py-2">
                    {member.relation || "Hubungan belum diisi"} · {member.gender || "Gender belum diisi"} · {member.is_active === null ? "Status belum diisi" : member.is_active ? "Aktif" : "Tidak aktif"}
                  </li>
                ))}
              </ul>
            </article>
          ))
        )}
      </section>
    </DashboardShell>
  );
}
