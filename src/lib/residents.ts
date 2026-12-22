import fs from "node:fs/promises";
import path from "node:path";

export type OccupancyStatus = "Tetap" | "Kontrak";
export type ActiveStatus = "Aktif" | "Pindah";
export type FamilyRelation = "Kepala Keluarga" | "Istri" | "Anak" | "Lainnya";
export type Gender = "L" | "P";

export interface Household {
  id: string;
  noKK: string;
  blok: string;
  unit: string;
  statusHunian: OccupancyStatus;
  statusAktif: ActiveStatus;
  createdAt: string;
}

export interface Resident {
  id: string;
  householdId: string;
  nik: string;
  nama: string;
  hubungan: FamilyRelation;
  jenisKelamin: Gender;
  tanggalLahir: string;
  noHp: string;
  pekerjaan: string;
  statusWarga: ActiveStatus;
}

export interface ResidentsDatabase {
  households: Household[];
  residents: Resident[];
}

const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "residents.json");

const SEED_DATA: ResidentsDatabase = {
  households: [
    {
      id: "kk-01",
      noKK: "3275041203850001",
      blok: "Blok A",
      unit: "Blok A No. 01",
      statusHunian: "Tetap",
      statusAktif: "Aktif",
      createdAt: "2024-01-10",
    },
    {
      id: "kk-02",
      noKK: "3275042207880004",
      blok: "Blok B",
      unit: "Blok B No. 05",
      statusHunian: "Tetap",
      statusAktif: "Aktif",
      createdAt: "2024-01-12",
    },
    {
      id: "kk-03",
      noKK: "3275040511930009",
      blok: "Blok C",
      unit: "Blok C No. 12",
      statusHunian: "Kontrak",
      statusAktif: "Aktif",
      createdAt: "2025-03-01",
    },
    {
      id: "kk-04",
      noKK: "3275041809790002",
      blok: "Blok A",
      unit: "Blok A No. 08",
      statusHunian: "Tetap",
      statusAktif: "Aktif",
      createdAt: "2024-02-05",
    },
    {
      id: "kk-05",
      noKK: "3275043001950007",
      blok: "Blok B",
      unit: "Blok B No. 11",
      statusHunian: "Kontrak",
      statusAktif: "Aktif",
      createdAt: "2025-08-14",
    },
    {
      id: "kk-06",
      noKK: "3275041106700003",
      blok: "Blok C",
      unit: "Blok C No. 03",
      statusHunian: "Tetap",
      statusAktif: "Pindah",
      createdAt: "2023-11-20",
    },
  ],
  residents: [
    // KK-01: Budi Santoso (Ketua RT)
    {
      id: "w-01",
      householdId: "kk-01",
      nik: "3275041203850001",
      nama: "Budi Santoso",
      hubungan: "Kepala Keluarga",
      jenisKelamin: "L",
      tanggalLahir: "1985-03-12",
      noHp: "081234567890",
      pekerjaan: "Karyawan Swasta",
      statusWarga: "Aktif",
    },
    {
      id: "w-02",
      householdId: "kk-01",
      nik: "3275045408870002",
      nama: "Dewi Lestari",
      hubungan: "Istri",
      jenisKelamin: "P",
      tanggalLahir: "1987-08-14",
      noHp: "081234567891",
      pekerjaan: "Guru SD",
      statusWarga: "Aktif",
    },
    {
      id: "w-03",
      householdId: "kk-01",
      nik: "3275041505120003",
      nama: "Rafi Santoso",
      hubungan: "Anak",
      jenisKelamin: "L",
      tanggalLahir: "2012-05-15",
      noHp: "-",
      pekerjaan: "Pelajar",
      statusWarga: "Aktif",
    },
    // KK-02: Siti Rahmawati (Bendahara)
    {
      id: "w-04",
      householdId: "kk-02",
      nik: "3275042207880004",
      nama: "Hendra Wijaya",
      hubungan: "Kepala Keluarga",
      jenisKelamin: "L",
      tanggalLahir: "1986-07-22",
      noHp: "081298765400",
      pekerjaan: "Wiraswasta",
      statusWarga: "Aktif",
    },
    {
      id: "w-05",
      householdId: "kk-02",
      nik: "3275046104890005",
      nama: "Siti Rahmawati",
      hubungan: "Istri",
      jenisKelamin: "P",
      tanggalLahir: "1989-04-21",
      noHp: "081298765432",
      pekerjaan: "Akuntan",
      statusWarga: "Aktif",
    },
    {
      id: "w-06",
      householdId: "kk-02",
      nik: "3275045011210006",
      nama: "Nadia Wijaya",
      hubungan: "Anak",
      jenisKelamin: "P",
      tanggalLahir: "2021-11-10",
      noHp: "-",
      pekerjaan: "Belum Bekerja",
      statusWarga: "Aktif",
    },
    // KK-03: Andi Pratama (Warga)
    {
      id: "w-07",
      householdId: "kk-03",
      nik: "3275040511930009",
      nama: "Andi Pratama",
      hubungan: "Kepala Keluarga",
      jenisKelamin: "L",
      tanggalLahir: "1993-11-05",
      noHp: "081355551234",
      pekerjaan: "Desainer Produk",
      statusWarga: "Aktif",
    },
    {
      id: "w-08",
      householdId: "kk-03",
      nik: "3275044902950010",
      nama: "Rina Amelia",
      hubungan: "Istri",
      jenisKelamin: "P",
      tanggalLahir: "1995-02-09",
      noHp: "081355551235",
      pekerjaan: "Ibu Rumah Tangga",
      statusWarga: "Aktif",
    },
    // KK-04: Lansia / Tetap
    {
      id: "w-09",
      householdId: "kk-04",
      nik: "3275041809580001",
      nama: "Slamet Riyadi",
      hubungan: "Kepala Keluarga",
      jenisKelamin: "L",
      tanggalLahir: "1958-09-18",
      noHp: "081122334455",
      pekerjaan: "Pensiunan",
      statusWarga: "Aktif",
    },
    {
      id: "w-10",
      householdId: "kk-04",
      nik: "3275044406610002",
      nama: "Sri Wahyuni",
      hubungan: "Istri",
      jenisKelamin: "P",
      tanggalLahir: "1961-06-04",
      noHp: "081122334456",
      pekerjaan: "Ibu Rumah Tangga",
      statusWarga: "Aktif",
    },
    // KK-05: Kontrak
    {
      id: "w-11",
      householdId: "kk-05",
      nik: "3275043001950007",
      nama: "Fajar Nugroho",
      hubungan: "Kepala Keluarga",
      jenisKelamin: "L",
      tanggalLahir: "1995-01-30",
      noHp: "085611223344",
      pekerjaan: "Teknisi Jaringan",
      statusWarga: "Aktif",
    },
    // KK-06: Pindah
    {
      id: "w-12",
      householdId: "kk-06",
      nik: "3275041106700003",
      nama: "Agus Salim",
      hubungan: "Kepala Keluarga",
      jenisKelamin: "L",
      tanggalLahir: "1970-06-11",
      noHp: "081788990011",
      pekerjaan: "Pedagang",
      statusWarga: "Pindah",
    },
  ],
};

async function ensureDataFile(): Promise<void> {
  try {
    await fs.access(DATA_FILE);
  } catch {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(DATA_FILE, JSON.stringify(SEED_DATA, null, 2), "utf8");
  }
}

export async function readResidentsDb(): Promise<ResidentsDatabase> {
  await ensureDataFile();
  const raw = await fs.readFile(DATA_FILE, "utf8");
  return JSON.parse(raw) as ResidentsDatabase;
}

export async function writeResidentsDb(db: ResidentsDatabase): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(db, null, 2), "utf8");
}

export function maskNumber(value: string): string {
  if (!value || value.length < 8) return value;
  return `${value.slice(0, 4)}••••••••${value.slice(-4)}`;
}
