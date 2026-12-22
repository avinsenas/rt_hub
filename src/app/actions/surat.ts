"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { generateNomorSurat, updateSuratDb } from "@/lib/surat";
import { SURAT_JENIS } from "@/lib/surat-jenis";
import type { ActionResult } from "@/app/actions/residents";

function today() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(new Date());
}

export async function createSuratAction(formData: FormData): Promise<ActionResult> {
  const user = await getSession();
  if (!user || user.role === "ketua_rt") return { ok: false, message: "Akun ini tidak dapat mengajukan surat." };
  const jenis = SURAT_JENIS.find((value) => value === formData.get("jenis"));
  const raw = formData.get("keperluan");
  const keperluan = typeof raw === "string" ? raw.trim() : "";
  if (!jenis || keperluan.length < 5 || keperluan.length > 1000) {
    return { ok: false, message: "Pilih jenis surat dan isi keperluan (5–1000 karakter)." };
  }
  await updateSuratDb((db) => {
    db.requests.unshift({
      id: randomUUID(), jenis, keperluan, pemohonId: user.id, pemohonNama: user.name,
      pemohonUnit: user.unit, pemohonEmail: user.email, tanggalAjuan: today(), status: "Menunggu",
    });
    return true;
  });
  revalidatePath("/dashboard/surat");
  return { ok: true, message: "Pengajuan berhasil dikirim ke Ketua RT." };
}

export async function printSuratAction(suratId: string) {
  const user = await getSession();
  if (user?.role !== "ketua_rt") return { ok: false, message: "Hanya Ketua RT yang dapat mencetak surat." } as const;

  let letter: { nomor: string; tanggal: string; ketua: string } | undefined;
  const updated = await updateSuratDb((db) => {
    const surat = db.requests.find((item) => item.id === suratId);
    if (!surat || surat.status === "Ditolak") return false;
    const isNew = surat.status === "Menunggu";
    const tanggal = surat.tanggalProses ?? today();
    const ketua = surat.diprosesOleh ?? user.name;
    if (!surat.nomorSurat) surat.nomorSurat = generateNomorSurat(++db.lastNumber, tanggal);
    letter = { nomor: surat.nomorSurat, tanggal, ketua };
    if (!isNew && surat.status === "Selesai" && surat.tanggalProses && surat.diprosesOleh) return false;
    surat.status = "Selesai";
    surat.diprosesOleh = ketua;
    surat.tanggalProses = tanggal;
    return true;
  });
  if (updated) revalidatePath("/dashboard/surat");
  return letter
    ? { ok: true, letter } as const
    : { ok: false, message: "Pengajuan tidak ditemukan atau tidak dapat dicetak." } as const;
}
