import fs from "node:fs/promises";
import path from "node:path";

export type SuratStatus = "Menunggu" | "Selesai" | "Disetujui" | "Ditolak";

import type { SuratJenis } from "./surat-jenis";
export type { SuratJenis } from "./surat-jenis";

export interface SuratRequest {
  id: string;
  nomorSurat?: string;
  jenis: SuratJenis;
  keperluan: string;
  pemohonId: string;
  pemohonNama: string;
  pemohonUnit: string;
  pemohonEmail: string;
  tanggalAjuan: string; // YYYY-MM-DD
  status: SuratStatus;
  catatanPengurus?: string;
  diprosesOleh?: string;
  tanggalProses?: string;
}

export interface SuratDatabase {
  requests: SuratRequest[];
  lastNumber: number;
}

const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "surat.json");

const SEED_SURAT: SuratDatabase = {
  lastNumber: 2,
  requests: [
    {
      id: "srt-01",
      nomorSurat: "001/RT04-RW02/XII/2026",
      jenis: "Surat Keterangan Domisili",
      keperluan: "Persyaratan administrasi perbankan / pembukaan rekening",
      pemohonId: "usr-warga-01",
      pemohonNama: "Andi Pratama",
      pemohonUnit: "Blok C No. 12",
      pemohonEmail: "warga@rt04.id",
      tanggalAjuan: "2026-12-10",
      status: "Disetujui",
      catatanPengurus: "Silakan ambil surat bertanda tangan di rumah Ketua RT.",
      diprosesOleh: "Budi Santoso",
      tanggalProses: "2026-12-11",
    },
    {
      id: "srt-02",
      jenis: "Pengantar KTP",
      keperluan: "Pembaruan e-KTP karena perubahan alamat domisili",
      pemohonId: "usr-warga-01",
      pemohonNama: "Andi Pratama",
      pemohonUnit: "Blok C No. 12",
      pemohonEmail: "warga@rt04.id",
      tanggalAjuan: "2026-12-20",
      status: "Menunggu",
    },
    {
      id: "srt-03",
      nomorSurat: "002/RT04-RW02/XII/2026",
      jenis: "Surat Keterangan Usaha",
      keperluan: "Pengajuan izin usaha mikro (warung sembako) ke kelurahan",
      pemohonId: "usr-bendahara-01",
      pemohonNama: "Siti Rahmawati",
      pemohonUnit: "Blok B No. 05",
      pemohonEmail: "bendahara@rt04.id",
      tanggalAjuan: "2026-12-14",
      status: "Disetujui",
      catatanPengurus: "Disetujui. Sudah diverifikasi lokasi usaha.",
      diprosesOleh: "Budi Santoso",
      tanggalProses: "2026-12-15",
    },
  ],
};

export async function readSuratDb(): Promise<SuratDatabase> {
  try {
    return JSON.parse(await fs.readFile(DATA_FILE, "utf8")) as SuratDatabase;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return structuredClone(SEED_SURAT);
    throw error;
  }
}

// Serialize updates within the local server process.
let queue: Promise<unknown> = Promise.resolve();
export function updateSuratDb(change: (db: SuratDatabase) => boolean): Promise<boolean> {
  const update = queue.then(async () => {
    const db = await readSuratDb();
    if (!change(db)) return false;
    await fs.mkdir(DATA_DIR, { recursive: true });
    const temp = `${DATA_FILE}.tmp`;
    await fs.writeFile(temp, JSON.stringify(db, null, 2), "utf8");
    await fs.rename(temp, DATA_FILE);
    return true;
  });
  queue = update.catch(() => undefined);
  return update;
}

export function generateNomorSurat(seq: number, dateStr: string): string {
  const padded = String(seq).padStart(3, "0");
  const date = new Date(dateStr);
  const year = Number.isNaN(date.getTime()) ? new Date().getFullYear() : date.getFullYear();
  const romans = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
  const monthIdx = Number.isNaN(date.getTime()) ? new Date().getMonth() : date.getMonth();
  return `${padded}/RT04-RW02/${romans[monthIdx]}/${year}`;
}
