"use client";

import { useMemo, useState, useTransition } from "react";
import {
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  Home,
  Lock,
  Plus,
  Search,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import type {
  ActiveStatus,
  FamilyRelation,
  Household,
  OccupancyStatus,
  Resident,
} from "@/lib/residents";
import {
  addResidentAction,
  createHouseholdAction,
  deleteResidentAction,
  updateHouseholdStatusAction,
  updateResidentAction,
} from "@/app/actions/residents";

interface ResidentsManagerProps {
  households: Household[];
  residents: Resident[];
  isManager: boolean;
  userUnit: string;
}

type ViewTab = "kk" | "warga";

export function ResidentsManager({
  households,
  residents,
  isManager,
  userUnit,
}: ResidentsManagerProps) {
  const [tab, setTab] = useState<ViewTab>("kk");
  const [search, setSearch] = useState("");
  const [blokFilter, setBlokFilter] = useState("Semua");
  const [hunianFilter, setHunianFilter] = useState("Semua");
  const [statusFilter, setStatusFilter] = useState<"Semua" | ActiveStatus>("Aktif");

  const [selectedHouseholdId, setSelectedHouseholdId] = useState<string | null>(null);
  const [showAddKK, setShowAddKK] = useState(false);
  const [addMemberHouseholdId, setAddMemberHouseholdId] = useState<string | null>(null);
  const [editingResident, setEditingResident] = useState<Resident | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const blokOptions = useMemo(() => {
    const set = new Set(households.map((h) => h.blok));
    return ["Semua", ...Array.from(set).sort()];
  }, [households]);

  const stats = useMemo(() => {
    const activeHouseholds = households.filter((h) => h.statusAktif === "Aktif");
    const activeResidents = residents.filter((r) => r.statusWarga === "Aktif");
    const tetapCount = activeHouseholds.filter((h) => h.statusHunian === "Tetap").length;
    const kontrakCount = activeHouseholds.filter((h) => h.statusHunian === "Kontrak").length;
    const maleCount = activeResidents.filter((r) => r.jenisKelamin === "L").length;
    const femaleCount = activeResidents.filter((r) => r.jenisKelamin === "P").length;

    return {
      totalKK: activeHouseholds.length,
      totalWarga: activeResidents.length,
      tetapCount,
      kontrakCount,
      maleCount,
      femaleCount,
    };
  }, [households, residents]);

  const householdMap = useMemo(() => {
    const map = new Map<string, Household>();
    for (const h of households) map.set(h.id, h);
    return map;
  }, [households]);

  const membersByHousehold = useMemo(() => {
    const map = new Map<string, Resident[]>();
    for (const r of residents) {
      const list = map.get(r.householdId) ?? [];
      list.push(r);
      map.set(r.householdId, list);
    }
    return map;
  }, [residents]);

  const filteredHouseholds = useMemo(() => {
    const q = search.trim().toLowerCase();
    return households.filter((h) => {
      if (blokFilter !== "Semua" && h.blok !== blokFilter) return false;
      if (hunianFilter !== "Semua" && h.statusHunian !== hunianFilter) return false;
      if (statusFilter !== "Semua" && h.statusAktif !== statusFilter) return false;
      if (!q) return true;

      const members = membersByHousehold.get(h.id) ?? [];
      const matchKK =
        h.noKK.toLowerCase().includes(q) || h.unit.toLowerCase().includes(q);
      const matchMember = members.some(
        (m) => m.nama.toLowerCase().includes(q) || m.nik.toLowerCase().includes(q)
      );
      return matchKK || matchMember;
    });
  }, [households, membersByHousehold, search, blokFilter, hunianFilter, statusFilter]);

  const filteredResidents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return residents.filter((r) => {
      const hh = householdMap.get(r.householdId);
      if (blokFilter !== "Semua" && hh?.blok !== blokFilter) return false;
      if (hunianFilter !== "Semua" && hh?.statusHunian !== hunianFilter) return false;
      if (statusFilter !== "Semua" && r.statusWarga !== statusFilter) return false;
      if (!q) return true;

      return (
        r.nama.toLowerCase().includes(q) ||
        r.nik.toLowerCase().includes(q) ||
        (hh?.unit.toLowerCase().includes(q) ?? false) ||
        (hh?.noKK.toLowerCase().includes(q) ?? false)
      );
    });
  }, [residents, householdMap, search, blokFilter, hunianFilter, statusFilter]);

  const selectedHousehold = selectedHouseholdId
    ? householdMap.get(selectedHouseholdId) ?? null
    : null;

  const handleExportCsv = () => {
    const header = [
      "No. KK",
      "Unit/Rumah",
      "Status Hunian",
      "NIK",
      "Nama Lengkap",
      "Hubungan",
      "JK",
      "Tanggal Lahir",
      "No. HP",
      "Pekerjaan",
      "Status Warga",
    ];
    const rows = filteredResidents.map((r) => {
      const hh = householdMap.get(r.householdId);
      return [
        hh?.noKK ?? "-",
        hh?.unit ?? "-",
        hh?.statusHunian ?? "-",
        r.nik,
        r.nama,
        r.hubungan,
        r.jenisKelamin,
        r.tanggalLahir,
        r.noHp,
        r.pekerjaan,
        r.statusWarga,
      ]
        .map((v) => `"${String(v).replaceAll('"', '""')}"`)
        .join(",");
    });

    const csv = [header.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `data-warga-rt04-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const runAction = (fn: () => Promise<{ ok: boolean; message: string }>, onOk?: () => void) => {
    startTransition(async () => {
      const res = await fn();
      setFeedback(res);
      if (res.ok && onOk) onOk();
    });
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Data Warga & Kartu Keluarga
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Direktori warga, kartu keluarga, dan status hunian RT 04 / RW 02.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isManager && (
            <>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50"
              >
                <Download className="h-4 w-4 text-slate-500" />
                <span>Ekspor CSV</span>
              </button>
              <button
                type="button"
                onClick={() => setShowAddKK(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-700"
              >
                <Plus className="h-4 w-4" />
                <span>Tambah KK Baru</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Role privacy notice for regular residents */}
      {!isManager && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-900">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div>
            <span className="font-semibold">Mode Akses Warga ({userUnit}):</span>{" "}
            Anda dapat melihat data KK Anda sendiri secara penuh. Untuk menjaga privasi,
            NIK dan No. KK warga lain disamarkan, dan perubahan data hanya dilakukan oleh pengurus RT.
          </div>
        </div>
      )}

      {/* Feedback Banner */}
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

      {/* Summary Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Total KK Aktif</span>
            <Home className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{stats.totalKK}</p>
          <p className="mt-1 text-xs text-slate-500">Kartu Keluarga terdaftar</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Total Jiwa Aktif</span>
            <Users className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{stats.totalWarga}</p>
          <p className="mt-1 text-xs text-slate-500">Warga berdomisili aktif</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <span className="text-xs font-medium text-slate-500">Status Hunian</span>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {stats.tetapCount}{" "}
            <span className="text-sm font-normal text-slate-400">/</span>{" "}
            {stats.kontrakCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">KK Tetap vs Kontrak</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <span className="text-xs font-medium text-slate-500">Komposisi Gender</span>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {stats.maleCount}L{" "}
            <span className="text-sm font-normal text-slate-400">·</span>{" "}
            {stats.femaleCount}P
          </p>
          <p className="mt-1 text-xs text-slate-500">Laki-laki & Perempuan</p>
        </div>
      </div>

      {/* Filter & View Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Tabs */}
          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setTab("kk")}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                tab === "kk"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Per Kartu Keluarga ({filteredHouseholds.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("warga")}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                tab === "warga"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Per Individu Warga ({filteredResidents.length})
            </button>
          </div>

          {/* Search & Select Filters */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 sm:w-64 sm:flex-none">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama, NIK, No. KK, blok..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              />
            </div>

            <select
              value={blokFilter}
              onChange={(e) => setBlokFilter(e.target.value)}
              aria-label="Filter Blok"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:border-emerald-600 focus:outline-none"
            >
              {blokOptions.map((b) => (
                <option key={b} value={b}>
                  {b === "Semua" ? "Semua Blok" : b}
                </option>
              ))}
            </select>

            <select
              value={hunianFilter}
              onChange={(e) => setHunianFilter(e.target.value)}
              aria-label="Filter Status Hunian"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:border-emerald-600 focus:outline-none"
            >
              <option value="Semua">Semua Hunian</option>
              <option value="Tetap">Tetap</option>
              <option value="Kontrak">Kontrak</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as "Semua" | ActiveStatus)}
              aria-label="Filter Status Aktif"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:border-emerald-600 focus:outline-none"
            >
              <option value="Aktif">Status: Aktif</option>
              <option value="Pindah">Status: Pindah</option>
              <option value="Semua">Semua Status</option>
            </select>
          </div>
        </div>

        {/* Table Content */}
        <div className="mt-4 overflow-x-auto">
          {tab === "kk" ? (
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 pr-4">Unit / Rumah</th>
                  <th className="py-3 pr-4">No. Kartu Keluarga</th>
                  <th className="py-3 pr-4">Kepala Keluarga</th>
                  <th className="py-3 pr-4">Anggota</th>
                  <th className="py-3 pr-4">Hunian</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredHouseholds.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-sm text-slate-500">
                      Tidak ada data Kartu Keluarga yang cocok dengan filter.
                    </td>
                  </tr>
                ) : (
                  filteredHouseholds.map((hh) => {
                    const members = membersByHousehold.get(hh.id) ?? [];
                    const head =
                      members.find((m) => m.hubungan === "Kepala Keluarga") ?? members[0];
                    const isOwn = hh.unit === userUnit;
                    return (
                      <tr key={hh.id} className="hover:bg-slate-50/70">
                        <td className="py-3.5 pr-4 font-semibold text-slate-900">
                          <div className="flex items-center gap-2">
                            <span>{hh.unit}</span>
                            {isOwn && (
                              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                                Rumah Anda
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 pr-4 font-mono text-xs text-slate-600">
                          {hh.noKK}
                        </td>
                        <td className="py-3.5 pr-4 text-slate-800">
                          {head?.nama ?? "-"}
                        </td>
                        <td className="py-3.5 pr-4 text-xs text-slate-600">
                          {members.length} jiwa
                        </td>
                        <td className="py-3.5 pr-4">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                              hh.statusHunian === "Tetap"
                                ? "bg-sky-50 text-sky-700"
                                : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            {hh.statusHunian}
                          </span>
                        </td>
                        <td className="py-3.5 pr-4">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                              hh.statusAktif === "Aktif"
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {hh.statusAktif}
                          </span>
                        </td>
                        <td className="py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedHouseholdId(hh.id)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>Detail</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          ) : (
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 pr-4">Nama Lengkap</th>
                  <th className="py-3 pr-4">NIK</th>
                  <th className="py-3 pr-4">Unit / Hubungan</th>
                  <th className="py-3 pr-4">JK</th>
                  <th className="py-3 pr-4">No. HP</th>
                  <th className="py-3 pr-4">Status</th>
                  {isManager && <th className="py-3 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredResidents.length === 0 ? (
                  <tr>
                    <td
                      colSpan={isManager ? 7 : 6}
                      className="py-10 text-center text-sm text-slate-500"
                    >
                      Tidak ada data warga yang cocok dengan filter.
                    </td>
                  </tr>
                ) : (
                  filteredResidents.map((r) => {
                    const hh = householdMap.get(r.householdId);
                    return (
                      <tr key={r.id} className="hover:bg-slate-50/70">
                        <td className="py-3.5 pr-4">
                          <p className="font-semibold text-slate-900">{r.nama}</p>
                          <p className="text-xs text-slate-500">{r.pekerjaan}</p>
                        </td>
                        <td className="py-3.5 pr-4 font-mono text-xs text-slate-600">
                          {r.nik}
                        </td>
                        <td className="py-3.5 pr-4">
                          <p className="text-xs font-semibold text-slate-800">
                            {hh?.unit ?? "-"}
                          </p>
                          <p className="text-xs text-slate-500">{r.hubungan}</p>
                        </td>
                        <td className="py-3.5 pr-4 text-xs text-slate-700">
                          {r.jenisKelamin}
                        </td>
                        <td className="py-3.5 pr-4 text-xs text-slate-600">
                          {r.noHp}
                        </td>
                        <td className="py-3.5 pr-4">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                              r.statusWarga === "Aktif"
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {r.statusWarga}
                          </span>
                        </td>
                        {isManager && (
                          <td className="py-3.5 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setEditingResident(r)}
                                aria-label={`Edit ${r.nama}`}
                                className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={isPending}
                                onClick={() => {
                                  if (confirm(`Hapus data warga ${r.nama}?`)) {
                                    runAction(() => deleteResidentAction(r.id));
                                  }
                                }}
                                aria-label={`Hapus ${r.nama}`}
                                className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Modal: Detail KK */}
      {selectedHousehold && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                  Detail Kartu Keluarga
                </span>
                <h2 className="mt-1 text-xl font-bold text-slate-900">
                  {selectedHousehold.unit}
                </h2>
                <p className="mt-0.5 font-mono text-xs text-slate-500">
                  No. KK: {selectedHousehold.noKK}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedHouseholdId(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {isManager && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-3">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-medium text-slate-600">Status KK:</span>
                  <select
                    defaultValue={selectedHousehold.statusHunian}
                    onChange={(e) =>
                      runAction(() =>
                        updateHouseholdStatusAction(
                          selectedHousehold.id,
                          e.target.value as OccupancyStatus,
                          selectedHousehold.statusAktif
                        )
                      )
                    }
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700"
                  >
                    <option value="Tetap">Tetap</option>
                    <option value="Kontrak">Kontrak</option>
                  </select>
                  <select
                    defaultValue={selectedHousehold.statusAktif}
                    onChange={(e) =>
                      runAction(() =>
                        updateHouseholdStatusAction(
                          selectedHousehold.id,
                          selectedHousehold.statusHunian,
                          e.target.value as ActiveStatus
                        )
                      )
                    }
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700"
                  >
                    <option value="Aktif">Aktif</option>
                    <option value="Pindah">Pindah</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => setAddMemberHouseholdId(selectedHousehold.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  <span>Tambah Anggota</span>
                </button>
              </div>
            )}

            <div className="mt-4 space-y-2.5">
              {(membersByHousehold.get(selectedHousehold.id) ?? []).map((m) => (
                <div
                  key={m.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3.5"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-slate-900">{m.nama}</p>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                        {m.hubungan}
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-xs text-slate-500">
                      NIK: {m.nik} · {m.jenisKelamin === "L" ? "Laki-laki" : "Perempuan"} ·{" "}
                      {m.tanggalLahir}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Pekerjaan: {m.pekerjaan} · HP: {m.noHp}
                    </p>
                  </div>

                  {isManager && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditingResident(m)}
                        className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Edit
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Tambah KK Baru */}
      {showAddKK && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-bold text-slate-900">Tambah Kartu Keluarga Baru</h2>
              <button
                type="button"
                onClick={() => setShowAddKK(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form
              action={(fd) =>
                runAction(() => createHouseholdAction(fd), () => setShowAddKK(false))
              }
              className="mt-4 space-y-3.5 text-sm"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">No. KK *</label>
                  <input
                    name="noKK"
                    required
                    placeholder="16 digit No. KK"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Status Hunian</label>
                  <select
                    name="statusHunian"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  >
                    <option value="Tetap">Tetap</option>
                    <option value="Kontrak">Kontrak</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Blok *</label>
                  <input
                    name="blok"
                    required
                    placeholder="contoh: Blok A"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">No. Rumah *</label>
                  <input
                    name="nomorRumah"
                    required
                    placeholder="contoh: 14"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <hr className="border-slate-200" />
              <p className="text-xs font-semibold text-slate-600">Data Kepala Keluarga</p>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">NIK *</label>
                  <input
                    name="headNik"
                    required
                    placeholder="16 digit NIK"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Nama Lengkap *</label>
                  <input
                    name="headName"
                    required
                    placeholder="Nama kepala keluarga"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Jenis Kelamin</label>
                  <select
                    name="headGender"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  >
                    <option value="L">Laki-laki</option>
                    <option value="P">Perempuan</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Tanggal Lahir</label>
                  <input
                    type="date"
                    name="headBirthDate"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">No. HP</label>
                  <input
                    name="headPhone"
                    placeholder="08..."
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Pekerjaan</label>
                  <input
                    name="headJob"
                    placeholder="Karyawan / Wiraswasta"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddKK(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {isPending ? "Menyimpan..." : "Simpan KK"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Tambah Anggota Keluarga */}
      {addMemberHouseholdId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-bold text-slate-900">Tambah Anggota Keluarga</h2>
              <button
                type="button"
                onClick={() => setAddMemberHouseholdId(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form
              action={(fd) =>
                runAction(() => addResidentAction(fd), () => setAddMemberHouseholdId(null))
              }
              className="mt-4 space-y-3 text-sm"
            >
              <input type="hidden" name="householdId" value={addMemberHouseholdId} />
              <div>
                <label className="block text-xs font-medium text-slate-700">NIK *</label>
                <input
                  name="nik"
                  required
                  placeholder="16 digit NIK"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Nama Lengkap *</label>
                <input
                  name="nama"
                  required
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Hubungan</label>
                  <select
                    name="hubungan"
                    defaultValue="Anak"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  >
                    <option value="Kepala Keluarga">Kepala Keluarga</option>
                    <option value="Istri">Istri</option>
                    <option value="Anak">Anak</option>
                    <option value="Lainnya">Lainnya</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Jenis Kelamin</label>
                  <select
                    name="jenisKelamin"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  >
                    <option value="L">Laki-laki</option>
                    <option value="P">Perempuan</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Tanggal Lahir</label>
                  <input
                    type="date"
                    name="tanggalLahir"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">No. HP</label>
                  <input
                    name="noHp"
                    placeholder="08..."
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Pekerjaan</label>
                <input
                  name="pekerjaan"
                  placeholder="Pelajar / Karyawan"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddMemberHouseholdId(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {isPending ? "Menyimpan..." : "Tambah Anggota"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Warga */}
      {editingResident && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-bold text-slate-900">Edit Data Warga</h2>
              <button
                type="button"
                onClick={() => setEditingResident(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form
              action={(fd) =>
                runAction(() => updateResidentAction(fd), () => setEditingResident(null))
              }
              className="mt-4 space-y-3 text-sm"
            >
              <input type="hidden" name="id" value={editingResident.id} />
              <div>
                <label className="block text-xs font-medium text-slate-700">Nama Lengkap *</label>
                <input
                  name="nama"
                  required
                  defaultValue={editingResident.nama}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Hubungan</label>
                  <select
                    name="hubungan"
                    defaultValue={editingResident.hubungan as FamilyRelation}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  >
                    <option value="Kepala Keluarga">Kepala Keluarga</option>
                    <option value="Istri">Istri</option>
                    <option value="Anak">Anak</option>
                    <option value="Lainnya">Lainnya</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Status Warga</label>
                  <select
                    name="statusWarga"
                    defaultValue={editingResident.statusWarga}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  >
                    <option value="Aktif">Aktif</option>
                    <option value="Pindah">Pindah</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">No. HP</label>
                <input
                  name="noHp"
                  defaultValue={editingResident.noHp}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Pekerjaan</label>
                <input
                  name="pekerjaan"
                  defaultValue={editingResident.pekerjaan}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingResident(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {isPending ? "Menyimpan..." : "Simpan Perubahan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
