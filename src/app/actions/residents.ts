"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import {
  type ActiveStatus,
  type FamilyRelation,
  type Gender,
  type OccupancyStatus,
  readResidentsDb,
  writeResidentsDb,
} from "@/lib/residents";

export interface ActionResult {
  ok: boolean;
  message: string;
}

function isManagerRole(role: string): boolean {
  return role === "ketua_rt" || role === "bendahara" || role === "sekretaris";
}

async function requireManager(): Promise<ActionResult | null> {
  const user = await getSession();
  if (!user) {
    return { ok: false, message: "Sesi berakhir. Silakan login kembali." };
  }
  if (!isManagerRole(user.role)) {
    return {
      ok: false,
      message: "Hanya pengurus RT yang dapat mengubah data warga & KK.",
    };
  }
  return null;
}

export async function createHouseholdAction(formData: FormData): Promise<ActionResult> {
  const authError = await requireManager();
  if (authError) return authError;

  const noKK = String(formData.get("noKK") ?? "").trim();
  const blok = String(formData.get("blok") ?? "").trim();
  const nomorRumah = String(formData.get("nomorRumah") ?? "").trim();
  const statusHunian = (String(formData.get("statusHunian") ?? "Tetap") as OccupancyStatus);
  const headNik = String(formData.get("headNik") ?? "").trim();
  const headName = String(formData.get("headName") ?? "").trim();
  const headGender = (String(formData.get("headGender") ?? "L") as Gender);
  const headBirthDate = String(formData.get("headBirthDate") ?? "").trim();
  const headPhone = String(formData.get("headPhone") ?? "").trim();
  const headJob = String(formData.get("headJob") ?? "").trim();

  if (!noKK || !blok || !nomorRumah || !headNik || !headName) {
    return {
      ok: false,
      message: "No. KK, Blok, No. Rumah, NIK, dan Nama Kepala Keluarga wajib diisi.",
    };
  }

  const db = await readResidentsDb();
  if (db.households.some((h) => h.noKK === noKK)) {
    return { ok: false, message: `No. KK ${noKK} sudah terdaftar.` };
  }

  const householdId = `kk-${Date.now()}`;
  const unit = `${blok} No. ${nomorRumah}`;

  db.households.unshift({
    id: householdId,
    noKK,
    blok,
    unit,
    statusHunian,
    statusAktif: "Aktif",
    createdAt: new Date().toISOString().slice(0, 10),
  });

  db.residents.unshift({
    id: `w-${Date.now()}`,
    householdId,
    nik: headNik,
    nama: headName,
    hubungan: "Kepala Keluarga",
    jenisKelamin: headGender,
    tanggalLahir: headBirthDate || "1990-01-01",
    noHp: headPhone || "-",
    pekerjaan: headJob || "-",
    statusWarga: "Aktif",
  });

  await writeResidentsDb(db);
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/warga");
  return { ok: true, message: `KK ${unit} (${headName}) berhasil ditambahkan.` };
}

export async function addResidentAction(formData: FormData): Promise<ActionResult> {
  const authError = await requireManager();
  if (authError) return authError;

  const householdId = String(formData.get("householdId") ?? "").trim();
  const nik = String(formData.get("nik") ?? "").trim();
  const nama = String(formData.get("nama") ?? "").trim();
  const hubungan = (String(formData.get("hubungan") ?? "Anak") as FamilyRelation);
  const jenisKelamin = (String(formData.get("jenisKelamin") ?? "L") as Gender);
  const tanggalLahir = String(formData.get("tanggalLahir") ?? "").trim();
  const noHp = String(formData.get("noHp") ?? "").trim();
  const pekerjaan = String(formData.get("pekerjaan") ?? "").trim();

  if (!householdId || !nik || !nama) {
    return { ok: false, message: "NIK dan Nama lengkap wajib diisi." };
  }

  const db = await readResidentsDb();
  if (!db.households.some((h) => h.id === householdId)) {
    return { ok: false, message: "Kartu Keluarga tidak ditemukan." };
  }
  if (db.residents.some((r) => r.nik === nik)) {
    return { ok: false, message: `NIK ${nik} sudah terdaftar.` };
  }

  db.residents.push({
    id: `w-${Date.now()}`,
    householdId,
    nik,
    nama,
    hubungan,
    jenisKelamin,
    tanggalLahir: tanggalLahir || "2000-01-01",
    noHp: noHp || "-",
    pekerjaan: pekerjaan || "-",
    statusWarga: "Aktif",
  });

  await writeResidentsDb(db);
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/warga");
  return { ok: true, message: `Anggota keluarga ${nama} berhasil ditambahkan.` };
}

export async function updateResidentAction(formData: FormData): Promise<ActionResult> {
  const authError = await requireManager();
  if (authError) return authError;

  const id = String(formData.get("id") ?? "").trim();
  const nama = String(formData.get("nama") ?? "").trim();
  const hubungan = (String(formData.get("hubungan") ?? "Anak") as FamilyRelation);
  const noHp = String(formData.get("noHp") ?? "").trim();
  const pekerjaan = String(formData.get("pekerjaan") ?? "").trim();
  const statusWarga = (String(formData.get("statusWarga") ?? "Aktif") as ActiveStatus);

  if (!id || !nama) {
    return { ok: false, message: "Nama warga wajib diisi." };
  }

  const db = await readResidentsDb();
  const idx = db.residents.findIndex((r) => r.id === id);
  if (idx === -1) {
    return { ok: false, message: "Data warga tidak ditemukan." };
  }

  db.residents[idx] = {
    ...db.residents[idx],
    nama,
    hubungan,
    noHp: noHp || "-",
    pekerjaan: pekerjaan || "-",
    statusWarga,
  };

  await writeResidentsDb(db);
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/warga");
  return { ok: true, message: `Data ${nama} berhasil diperbarui.` };
}

export async function updateHouseholdStatusAction(
  householdId: string,
  statusHunian: OccupancyStatus,
  statusAktif: ActiveStatus
): Promise<ActionResult> {
  const authError = await requireManager();
  if (authError) return authError;

  const db = await readResidentsDb();
  const idx = db.households.findIndex((h) => h.id === householdId);
  if (idx === -1) {
    return { ok: false, message: "Data KK tidak ditemukan." };
  }

  db.households[idx] = {
    ...db.households[idx],
    statusHunian,
    statusAktif,
  };

  await writeResidentsDb(db);
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/warga");
  return { ok: true, message: "Status KK berhasil diperbarui." };
}

export async function deleteResidentAction(residentId: string): Promise<ActionResult> {
  const authError = await requireManager();
  if (authError) return authError;

  const db = await readResidentsDb();
  const target = db.residents.find((r) => r.id === residentId);
  if (!target) {
    return { ok: false, message: "Data warga tidak ditemukan." };
  }

  db.residents = db.residents.filter((r) => r.id !== residentId);

  // If the household now has 0 residents, remove the empty household as well
  const remainingInHousehold = db.residents.filter(
    (r) => r.householdId === target.householdId
  );
  if (remainingInHousehold.length === 0) {
    db.households = db.households.filter((h) => h.id !== target.householdId);
  }

  await writeResidentsDb(db);
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/warga");
  return { ok: true, message: `Data ${target.nama} berhasil dihapus.` };
}
