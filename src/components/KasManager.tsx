"use client";

import { useMemo, useState, useTransition } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Plus,
  Search,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import { formatRupiah } from "@/lib/format";
import type {
  KasTransaction,
  MonthlyDuesRecord,
} from "@/lib/kas";
import {
  addTransactionAction,
  deleteTransactionAction,
  toggleDueStatusAction,
} from "@/app/actions/kas";

interface KasManagerProps {
  transactions: KasTransaction[];
  dues: MonthlyDuesRecord[];
  summary: {
    saldo: number;
    bulanIniMasuk: number;
    bulanIniKeluar: number;
    paidCount: number;
    totalDuesCount: number;
    currentMonth: string;
  };
  isManager: boolean;
  userUnit: string;
}

type KasTab = "transaksi" | "iuran";

export function KasManager({
  transactions,
  dues,
  summary,
  isManager,
  userUnit,
}: KasManagerProps) {
  const [tab, setTab] = useState<KasTab>("transaksi");
  const [typeFilter, setTypeFilter] = useState<"semua" | "masuk" | "keluar">("semua");
  const [search, setSearch] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const filteredTransactions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((t) => {
      if (typeFilter !== "semua" && t.tipe !== typeFilter) return false;
      if (!q) return true;
      return (
        t.keterangan.toLowerCase().includes(q) ||
        t.kategori.toLowerCase().includes(q) ||
        (t.unit?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [transactions, typeFilter, search]);

  const runAction = (fn: () => Promise<{ ok: boolean; message: string }>, onOk?: () => void) => {
    startTransition(async () => {
      const res = await fn();
      setFeedback(res);
      if (res.ok && onOk) onOk();
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Iuran & Kas RT 04
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Transparansi saldo kas, mutasi pemasukan/pengeluaran, dan status iuran warga.
          </p>
        </div>

        {isManager && (
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" />
            <span>Catat Transaksi Kas</span>
          </button>
        )}
      </div>

      {/* Feedback */}
      {feedback && (
        <div
          className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm ${
            feedback.ok
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="rounded-lg p-1 hover:bg-black/5"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-600 to-teal-700 p-5 text-white shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-emerald-100">Saldo Kas Saat Ini</span>
            <Wallet className="h-4 w-4 text-emerald-200" />
          </div>
          <p className="mt-2 text-2xl font-bold">{formatRupiah(summary.saldo)}</p>
          <p className="mt-1 text-xs text-emerald-100">Kas aktif RT 04 / RW 02</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Pemasukan Bulan Ini</span>
            <ArrowDownLeft className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {formatRupiah(summary.bulanIniMasuk)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Periode {summary.currentMonth}</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Pengeluaran Bulan Ini</span>
            <ArrowUpRight className="h-4 w-4 text-rose-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {formatRupiah(summary.bulanIniKeluar)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Operasional & perawatan</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Iuran Lunas</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {summary.paidCount} / {summary.totalDuesCount} KK
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {summary.totalDuesCount > 0
              ? `${Math.round((summary.paidCount / summary.totalDuesCount) * 100)}% terkumpul`
              : "-"}
          </p>
        </div>
      </div>

      {/* Tabs & Table */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setTab("transaksi")}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                tab === "transaksi"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Mutasi Kas ({filteredTransactions.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("iuran")}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                tab === "iuran"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Status Iuran {summary.currentMonth} ({dues.length})
            </button>
          </div>

          {tab === "transaksi" && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari keterangan / kategori..."
                  className="rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-xs focus:border-emerald-600 focus:outline-none"
                />
              </div>
              <select
                value={typeFilter}
                onChange={(e) =>
                  setTypeFilter(e.target.value as "semua" | "masuk" | "keluar")
                }
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700"
              >
                <option value="semua">Semua Tipe</option>
                <option value="masuk">Pemasukan</option>
                <option value="keluar">Pengeluaran</option>
              </select>
            </div>
          )}
        </div>

        <div className="mt-4 overflow-x-auto">
          {tab === "transaksi" ? (
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 pr-4">Tanggal</th>
                  <th className="py-3 pr-4">Kategori</th>
                  <th className="py-3 pr-4">Keterangan</th>
                  <th className="py-3 pr-4">Dicatat Oleh</th>
                  <th className="py-3 pr-4 text-right">Nominal</th>
                  {isManager && <th className="py-3 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTransactions.length === 0 ? (
                  <tr>
                    <td
                      colSpan={isManager ? 6 : 5}
                      className="py-10 text-center text-sm text-slate-500"
                    >
                      Belum ada transaksi kas yang sesuai filter.
                    </td>
                  </tr>
                ) : (
                  filteredTransactions.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 pr-4 font-mono text-xs text-slate-600">
                        {t.tanggal}
                      </td>
                      <td className="py-3.5 pr-4">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            t.tipe === "masuk"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-rose-50 text-rose-700"
                          }`}
                        >
                          {t.kategori}
                        </span>
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-slate-800">
                        {t.keterangan}
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-slate-500">
                        {t.dicatatOleh}
                      </td>
                      <td
                        className={`py-3.5 pr-4 text-right font-semibold ${
                          t.tipe === "masuk" ? "text-emerald-700" : "text-rose-600"
                        }`}
                      >
                        {t.tipe === "masuk" ? "+" : "-"}
                        {formatRupiah(t.nominal)}
                      </td>
                      {isManager && (
                        <td className="py-3.5 text-right">
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => {
                              if (confirm("Hapus catatan transaksi ini?")) {
                                runAction(() => deleteTransactionAction(t.id));
                              }
                            }}
                            aria-label="Hapus transaksi"
                            className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          ) : (
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 pr-4">Unit / Rumah</th>
                  <th className="py-3 pr-4">Kepala Keluarga</th>
                  <th className="py-3 pr-4">Nominal</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 pr-4">Tanggal Bayar</th>
                  {isManager && <th className="py-3 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {dues.map((d) => {
                  const isOwn = d.unit === userUnit;
                  return (
                    <tr key={d.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 pr-4 font-semibold text-slate-900">
                        <div className="flex items-center gap-2">
                          <span>{d.unit}</span>
                          {isOwn && (
                            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                              Rumah Anda
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 pr-4 text-slate-800">{d.kepalaKeluarga}</td>
                      <td className="py-3.5 pr-4 text-xs font-medium text-slate-700">
                        {formatRupiah(d.nominal)}
                      </td>
                      <td className="py-3.5 pr-4">
                        {d.lunas ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Lunas
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700">
                            <Clock className="h-3.5 w-3.5" />
                            Belum Bayar
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 pr-4 font-mono text-xs text-slate-500">
                        {d.tanggalBayar ?? "-"}
                      </td>
                      {isManager && (
                        <td className="py-3.5 text-right">
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => runAction(() => toggleDueStatusAction(d.id))}
                            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition disabled:opacity-50 ${
                              d.lunas
                                ? "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                                : "bg-emerald-600 text-white hover:bg-emerald-700"
                            }`}
                          >
                            {d.lunas ? "Batalkan Lunas" : "Tandai Lunas"}
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Modal: Catat Transaksi */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-bold text-slate-900">Catat Transaksi Kas</h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form
              action={(fd) =>
                runAction(() => addTransactionAction(fd), () => setShowAddModal(false))
              }
              className="mt-4 space-y-3.5 text-sm"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Tipe</label>
                  <select
                    name="tipe"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  >
                    <option value="masuk">Pemasukan (+)</option>
                    <option value="keluar">Pengeluaran (-)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Tanggal *</label>
                  <input
                    type="date"
                    name="tanggal"
                    required
                    defaultValue={new Date().toISOString().slice(0, 10)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">Kategori *</label>
                <input
                  name="kategori"
                  required
                  placeholder="contoh: Iuran Bulanan / Kebersihan / Listrik"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">Nominal (Rp) *</label>
                <input
                  type="number"
                  name="nominal"
                  required
                  min={1000}
                  step={500}
                  placeholder="50000"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">Keterangan *</label>
                <textarea
                  name="keterangan"
                  required
                  rows={2}
                  placeholder="Rincian pemasukan atau pengeluaran..."
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {isPending ? "Menyimpan..." : "Simpan Transaksi"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
