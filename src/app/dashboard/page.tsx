import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Home,
  MapPin,
  Megaphone,
  Shield,
  Users,
  Wallet,
} from "lucide-react";
import { getSession } from "@/lib/auth";
import { formatRupiah } from "@/lib/format";
import { computeKasSummary, readKasDb } from "@/lib/kas";
import { readSupabaseResidents } from "@/lib/supabase-residents";
import { DashboardShell } from "@/components/DashboardShell";

const ANNOUNCEMENTS = [
  {
    title: "Kerja Bakti Akhir Tahun",
    date: "Minggu, 27 Des 2026 · 07:00 WIB",
    desc: "Pembersihan saluran air Blok A–C dan perapian taman RT.",
  },
  {
    title: "Batas Pembayaran Iuran Desember",
    date: "Maksimal 31 Des 2026",
    desc: "Iuran lingkungan Rp 50.000/KK dapat disetorkan ke Bendahara RT.",
  },
];

export default async function DashboardPage() {
  const user = await getSession();
  if (!user) {
    redirect("/login");
  }

  const [residents, kasDb] = await Promise.all([
    readSupabaseResidents().catch(() => null),
    readKasDb(),
  ]);

  const activeResidents = residents?.filter((row) => row.is_active === true);
  const activeFamilies = activeResidents && new Set(activeResidents.map((row) => row.family_id)).size;

  const kasSummary = computeKasSummary(kasDb);
  const latestTransactions = kasDb.transactions.slice(0, 5);
  const unpaidDues = kasDb.dues.filter((d) => !d.lunas);
  const ownDue = kasDb.dues.find((d) => d.unit === user.unit);
  const isManager =
    user.role === "ketua_rt" ||
    user.role === "bendahara" ||
    user.role === "sekretaris";

  return (
    <DashboardShell user={user}>
      <div className="space-y-6">
        {/* Welcome Banner + Quick Actions */}
        <div className="flex flex-col justify-between gap-5 rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-600 to-teal-700 p-6 text-white shadow-sm lg:flex-row lg:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-emerald-50">
              <Shield className="h-3.5 w-3.5" />
              {user.roleLabel}
            </span>
            <h1 className="mt-3 text-2xl font-bold sm:text-3xl">
              Selamat datang, {user.name}
            </h1>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-emerald-100">
              <MapPin className="h-4 w-4" />
              <span>
                {user.unit} · {user.email}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/dashboard/warga"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-semibold text-emerald-800 shadow-xs transition hover:bg-emerald-50"
            >
              <Users className="h-4 w-4" />
              <span>Data Warga & KK</span>
            </Link>
            <Link
              href="/dashboard/kas"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-800/60 px-4 py-2.5 text-xs font-semibold text-white ring-1 ring-white/25 transition hover:bg-emerald-800/80"
            >
              <Wallet className="h-4 w-4" />
              <span>{isManager ? "Kelola Kas RT" : "Lihat Kas RT"}</span>
            </Link>
          </div>
        </div>

        {/* Row 1: 4 Live KPI Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Link
            href="/dashboard/warga"
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-emerald-300"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">
                Keluarga & Warga
              </span>
              <Home className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {activeResidents ? `${activeFamilies} KK · ${activeResidents.length} Jiwa` : "—"}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {activeResidents ? "Keluarga dan warga aktif" : "Data Supabase belum tersedia"}
            </p>
          </Link>

          <Link
            href="/dashboard/kas"
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-emerald-300"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">
                Saldo Kas RT
              </span>
              <Wallet className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {formatRupiah(kasSummary.saldo)}
            </p>
            <p className="mt-1 text-xs text-emerald-700 font-medium">
              +{formatRupiah(kasSummary.bulanIniMasuk)} masuk bulan ini
            </p>
          </Link>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">
                Progres Iuran {kasSummary.currentMonth}
              </span>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {kasSummary.paidCount} / {kasSummary.totalDuesCount} KK
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {kasSummary.totalDuesCount > 0
                ? `${Math.round((kasSummary.paidCount / kasSummary.totalDuesCount) * 100)}% sudah lunas`
                : "Belum ada tagihan"}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">
                Pengeluaran Bulan Ini
              </span>
              <ArrowUpRight className="h-4 w-4 text-rose-600" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {formatRupiah(kasSummary.bulanIniKeluar)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Operasional & kebersihan RT
            </p>
          </div>
        </div>

        {/* Row 2: Latest Transactions + Announcements / Dues */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Latest Kas Transactions */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Transaksi Kas Terbaru
                </h2>
                <p className="text-xs text-slate-500">
                  5 mutasi terakhir pemasukan & pengeluaran kas RT
                </p>
              </div>
              <Link
                href="/dashboard/kas"
                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
              >
                <span>Lihat semua</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="mt-3 divide-y divide-slate-100">
              {latestTransactions.map((trx) => (
                <div
                  key={trx.id}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        trx.tipe === "masuk"
                          ? "bg-emerald-50 text-emerald-600"
                          : "bg-rose-50 text-rose-600"
                      }`}
                    >
                      {trx.tipe === "masuk" ? (
                        <ArrowDownLeft className="h-4 w-4" />
                      ) : (
                        <ArrowUpRight className="h-4 w-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {trx.keterangan}
                      </p>
                      <p className="text-xs text-slate-500">
                        {trx.kategori} · {trx.tanggal}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 text-sm font-semibold ${
                      trx.tipe === "masuk" ? "text-emerald-700" : "text-rose-600"
                    }`}
                  >
                    {trx.tipe === "masuk" ? "+" : "-"}
                    {formatRupiah(trx.nominal)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Right Column: Announcements & Dues Reminder */}
          <div className="space-y-6 lg:col-span-5">
            {/* Dues Status Box */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <h2 className="text-base font-semibold text-slate-900">
                {isManager ? "Pantauan Iuran Bulan Ini" : "Status Iuran Anda"}
              </h2>
              {isManager ? (
                <div className="mt-3">
                  {unpaidDues.length === 0 ? (
                    <p className="rounded-xl bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
                      Semua KK sudah melunasi iuran bulan {kasSummary.currentMonth}.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      <p className="text-xs text-slate-500">
                        {unpaidDues.length} KK belum tercatat lunas:
                      </p>
                      {unpaidDues.map((d) => (
                        <div
                          key={d.id}
                          className="flex items-center justify-between rounded-xl bg-amber-50/70 px-3 py-2 text-xs"
                        >
                          <span className="font-semibold text-slate-800">
                            {d.unit} ({d.kepalaKeluarga})
                          </span>
                          <span className="font-medium text-amber-700">
                            {formatRupiah(d.nominal)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="mt-3 rounded-xl bg-slate-50 p-3.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-800">
                      {user.unit} · {kasSummary.currentMonth}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-semibold ${
                        ownDue?.lunas
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-amber-100 text-amber-700"
                      }`}
                    >
                      {ownDue?.lunas ? "Lunas" : "Belum Bayar"}
                    </span>
                  </div>
                  <p className="mt-1.5 text-slate-500">
                    Nominal iuran bulanan:{" "}
                    {formatRupiah(ownDue?.nominal ?? kasDb.defaultMonthlyFee)}
                  </p>
                </div>
              )}
            </div>

            {/* Announcements */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center gap-2">
                <Megaphone className="h-4 w-4 text-emerald-600" />
                <h2 className="text-base font-semibold text-slate-900">
                  Pengumuman Lingkungan
                </h2>
              </div>
              <div className="mt-3 space-y-3">
                {ANNOUNCEMENTS.map((item) => (
                  <div
                    key={item.title}
                    className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5"
                  >
                    <p className="text-xs font-semibold text-slate-900">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-[11px] font-medium text-emerald-700">
                      {item.date}
                    </p>
                    <p className="mt-1 text-xs text-slate-600">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
