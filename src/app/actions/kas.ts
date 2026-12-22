"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { readKasDb, type TransactionType, writeKasDb } from "@/lib/kas";
import type { ActionResult } from "@/app/actions/residents";

function isManagerRole(role: string): boolean {
  return role === "ketua_rt" || role === "bendahara" || role === "sekretaris";
}

export async function addTransactionAction(formData: FormData): Promise<ActionResult> {
  const user = await getSession();
  if (!user) return { ok: false, message: "Sesi berakhir. Silakan login kembali." };
  if (!isManagerRole(user.role)) {
    return { ok: false, message: "Hanya pengurus RT yang dapat mencatat transaksi kas." };
  }

  const tipe = String(formData.get("tipe") ?? "masuk") as TransactionType;
  const tanggal = String(formData.get("tanggal") ?? "").trim();
  const kategori = String(formData.get("kategori") ?? "").trim();
  const keterangan = String(formData.get("keterangan") ?? "").trim();
  const nominal = Number(formData.get("nominal") ?? 0);

  if (!tanggal || !kategori || !keterangan || !Number.isFinite(nominal) || nominal <= 0) {
    return {
      ok: false,
      message: "Tanggal, kategori, keterangan, dan nominal (> 0) wajib diisi.",
    };
  }

  const db = await readKasDb();
  db.transactions.unshift({
    id: `trx-${Date.now()}`,
    tanggal,
    tipe,
    kategori,
    keterangan,
    nominal: Math.round(nominal),
    dicatatOleh: user.name,
  });

  await writeKasDb(db);
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/kas");
  return { ok: true, message: "Transaksi kas berhasil dicatat." };
}

export async function toggleDueStatusAction(dueId: string): Promise<ActionResult> {
  const user = await getSession();
  if (!user) return { ok: false, message: "Sesi berakhir. Silakan login kembali." };
  if (!isManagerRole(user.role)) {
    return { ok: false, message: "Hanya pengurus RT yang dapat mengubah status iuran." };
  }

  const db = await readKasDb();
  const idx = db.dues.findIndex((d) => d.id === dueId);
  if (idx === -1) {
    return { ok: false, message: "Data tagihan iuran tidak ditemukan." };
  }

  const due = db.dues[idx];
  const nextPaid = !due.lunas;
  const today = new Date().toISOString().slice(0, 10);

  db.dues[idx] = {
    ...due,
    lunas: nextPaid,
    tanggalBayar: nextPaid ? today : undefined,
  };

  // Automatically record an income transaction when marked as paid
  if (nextPaid) {
    db.transactions.unshift({
      id: `trx-${Date.now()}`,
      tanggal: today,
      tipe: "masuk",
      kategori: "Iuran Bulanan",
      keterangan: `Iuran lingkungan ${due.bulan} - ${due.unit} (${due.kepalaKeluarga})`,
      nominal: due.nominal,
      unit: due.unit,
      dicatatOleh: user.name,
    });
  }

  await writeKasDb(db);
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/kas");
  return {
    ok: true,
    message: nextPaid
      ? `Iuran ${due.unit} ditandai Lunas dan dicatat ke kas.`
      : `Status iuran ${due.unit} diubah menjadi Belum Bayar.`,
  };
}

export async function deleteTransactionAction(trxId: string): Promise<ActionResult> {
  const user = await getSession();
  if (!user) return { ok: false, message: "Sesi berakhir. Silakan login kembali." };
  if (!isManagerRole(user.role)) {
    return { ok: false, message: "Hanya pengurus RT yang dapat menghapus transaksi." };
  }

  const db = await readKasDb();
  db.transactions = db.transactions.filter((t) => t.id !== trxId);

  await writeKasDb(db);
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/kas");
  return { ok: true, message: "Transaksi berhasil dihapus." };
}
