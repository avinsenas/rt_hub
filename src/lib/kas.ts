import fs from "node:fs/promises";
import path from "node:path";

export type TransactionType = "masuk" | "keluar";

export interface KasTransaction {
  id: string;
  tanggal: string; // YYYY-MM-DD
  tipe: TransactionType;
  kategori: string;
  keterangan: string;
  nominal: number;
  unit?: string; // Optional household unit for dues payments
  dicatatOleh: string;
}

export interface MonthlyDuesRecord {
  id: string;
  householdId: string;
  unit: string;
  kepalaKeluarga: string;
  bulan: string; // YYYY-MM, e.g. "2026-12"
  nominal: number;
  lunas: boolean;
  tanggalBayar?: string;
}

export interface KasDatabase {
  transactions: KasTransaction[];
  dues: MonthlyDuesRecord[];
  defaultMonthlyFee: number;
}

const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "kas.json");

const CURRENT_MONTH = "2026-12";

const SEED_KAS: KasDatabase = {
  defaultMonthlyFee: 50000,
  transactions: [
    {
      id: "trx-01",
      tanggal: "2026-12-18",
      tipe: "keluar",
      kategori: "Kebersihan & Taman",
      keterangan: "Pembelian sapu lidi, kantong sampah & cairan disinfektan",
      nominal: 185000,
      dicatatOleh: "Siti Rahmawati",
    },
    {
      id: "trx-02",
      tanggal: "2026-12-15",
      tipe: "masuk",
      kategori: "Iuran Bulanan",
      keterangan: "Iuran lingkungan Des 2026 - Blok C No. 12",
      nominal: 50000,
      unit: "Blok C No. 12",
      dicatatOleh: "Siti Rahmawati",
    },
    {
      id: "trx-03",
      tanggal: "2026-12-12",
      tipe: "keluar",
      kategori: "Listrik & PJU",
      keterangan: "Token listrik lampu penerangan jalan gang Blok A-C",
      nominal: 200000,
      dicatatOleh: "Siti Rahmawati",
    },
    {
      id: "trx-04",
      tanggal: "2026-12-08",
      tipe: "masuk",
      kategori: "Iuran Bulanan",
      keterangan: "Iuran lingkungan Des 2026 - Blok A No. 08",
      nominal: 50000,
      unit: "Blok A No. 08",
      dicatatOleh: "Siti Rahmawati",
    },
    {
      id: "trx-05",
      tanggal: "2026-12-05",
      tipe: "masuk",
      kategori: "Iuran Bulanan",
      keterangan: "Iuran lingkungan Des 2026 - Blok B No. 05",
      nominal: 50000,
      unit: "Blok B No. 05",
      dicatatOleh: "Siti Rahmawati",
    },
    {
      id: "trx-06",
      tanggal: "2026-12-02",
      tipe: "masuk",
      kategori: "Iuran Bulanan",
      keterangan: "Iuran lingkungan Des 2026 - Blok A No. 01",
      nominal: 50000,
      unit: "Blok A No. 01",
      dicatatOleh: "Siti Rahmawati",
    },
    {
      id: "trx-07",
      tanggal: "2026-11-28",
      tipe: "masuk",
      kategori: "Saldo Awal / Lainnya",
      keterangan: "Saldo kas RT periode November 2026",
      nominal: 4250000,
      dicatatOleh: "Siti Rahmawati",
    },
  ],
  dues: [
    {
      id: "due-kk01-202612",
      householdId: "kk-01",
      unit: "Blok A No. 01",
      kepalaKeluarga: "Budi Santoso",
      bulan: CURRENT_MONTH,
      nominal: 50000,
      lunas: true,
      tanggalBayar: "2026-12-02",
    },
    {
      id: "due-kk02-202612",
      householdId: "kk-02",
      unit: "Blok B No. 05",
      kepalaKeluarga: "Hendra Wijaya",
      bulan: CURRENT_MONTH,
      nominal: 50000,
      lunas: true,
      tanggalBayar: "2026-12-05",
    },
    {
      id: "due-kk03-202612",
      householdId: "kk-03",
      unit: "Blok C No. 12",
      kepalaKeluarga: "Andi Pratama",
      bulan: CURRENT_MONTH,
      nominal: 50000,
      lunas: true,
      tanggalBayar: "2026-12-15",
    },
    {
      id: "due-kk04-202612",
      householdId: "kk-04",
      unit: "Blok A No. 08",
      kepalaKeluarga: "Slamet Riyadi",
      bulan: CURRENT_MONTH,
      nominal: 50000,
      lunas: true,
      tanggalBayar: "2026-12-08",
    },
    {
      id: "due-kk05-202612",
      householdId: "kk-05",
      unit: "Blok B No. 11",
      kepalaKeluarga: "Fajar Nugroho",
      bulan: CURRENT_MONTH,
      nominal: 50000,
      lunas: false,
    },
  ],
};

async function ensureKasFile(): Promise<void> {
  try {
    await fs.access(DATA_FILE);
  } catch {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(DATA_FILE, JSON.stringify(SEED_KAS, null, 2), "utf8");
  }
}

export async function readKasDb(): Promise<KasDatabase> {
  await ensureKasFile();
  const raw = await fs.readFile(DATA_FILE, "utf8");
  return JSON.parse(raw) as KasDatabase;
}

export async function writeKasDb(db: KasDatabase): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(db, null, 2), "utf8");
}

export function computeKasSummary(db: KasDatabase, month = CURRENT_MONTH) {
  let totalMasuk = 0;
  let totalKeluar = 0;
  let bulanIniMasuk = 0;
  let bulanIniKeluar = 0;

  for (const t of db.transactions) {
    if (t.tipe === "masuk") {
      totalMasuk += t.nominal;
      if (t.tanggal.startsWith(month)) bulanIniMasuk += t.nominal;
    } else {
      totalKeluar += t.nominal;
      if (t.tanggal.startsWith(month)) bulanIniKeluar += t.nominal;
    }
  }

  const monthDues = db.dues.filter((d) => d.bulan === month);
  const paidCount = monthDues.filter((d) => d.lunas).length;

  return {
    saldo: totalMasuk - totalKeluar,
    totalMasuk,
    totalKeluar,
    bulanIniMasuk,
    bulanIniKeluar,
    paidCount,
    totalDuesCount: monthDues.length,
    currentMonth: month,
  };
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}
