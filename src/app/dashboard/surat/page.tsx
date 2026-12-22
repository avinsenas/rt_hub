import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { readSuratDb } from "@/lib/surat";
import { DashboardShell } from "@/components/DashboardShell";
import { SuratForm } from "@/components/SuratForm";
import { SuratPrintButton } from "@/components/SuratPrintButton";

export default async function SuratPage() {
  const user = await getSession();
  if (!user) redirect("/login");

  const isKetua = user.role === "ketua_rt";
  const { requests } = await readSuratDb();
  const visible = isKetua ? requests : requests.filter((item) => item.pemohonId === user.id);
  const ordered = [
    ...visible.filter((item) => item.status === "Menunggu"),
    ...visible.filter((item) => item.status !== "Menunggu"),
  ];

  return (
    <DashboardShell user={user}>
      <div className="space-y-6">
        <header className="rounded-2xl bg-emerald-700 p-6 text-white">
          <h1 className="text-2xl font-bold">Surat Pengantar RT</h1>
          <p className="mt-1 text-sm text-emerald-100">
            {isKetua ? "Tinjau dan proses pengajuan warga." : "Ajukan surat dan pantau status pengajuan Anda."}
          </p>
        </header>
        {!isKetua && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 text-slate-900">
            <h2 className="mb-4 text-lg font-semibold">Pengajuan baru</h2>
            <SuratForm />
          </section>
        )}
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">{isKetua ? "Kotak masuk pengajuan" : "Riwayat pengajuan saya"}</h2>
          {!ordered.length && <p className="text-sm text-slate-600">Belum ada pengajuan surat.</p>}
          {ordered.map((item) => (
            <article key={item.id} className="space-y-2 rounded-2xl border border-slate-200 bg-white p-5 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold">{item.jenis}</h3>
                <span className="rounded-full bg-slate-100 px-3 py-1 font-medium">{item.status}</span>
              </div>
              <p className="text-slate-600">{isKetua && `${item.pemohonNama} · ${item.pemohonUnit} · `}{item.tanggalAjuan}</p>
              <p className="whitespace-pre-wrap wrap-break-word">{item.keperluan}</p>
              {item.nomorSurat && <p>Nomor surat: {item.nomorSurat}</p>}
              {item.catatanPengurus && <p className="whitespace-pre-wrap wrap-break-word">Catatan Ketua RT: {item.catatanPengurus}</p>}
              {isKetua && item.status !== "Ditolak" && (
                <SuratPrintButton id={item.id} jenis={item.jenis} pemohonNama={item.pemohonNama} pemohonUnit={item.pemohonUnit} keperluan={item.keperluan} sudahDiproses={item.status !== "Menunggu"} />
              )}
            </article>
          ))}
        </section>
      </div>
    </DashboardShell>
  );
}
