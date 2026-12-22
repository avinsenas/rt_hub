export const SURAT_JENIS = [
  "Pengantar KTP",
  "Pengantar KK",
  "Surat Keterangan Domisili",
  "Surat Keterangan Usaha",
  "Surat Keterangan Tidak Mampu",
  "Pengantar Lainnya",
] as const;

export type SuratJenis = (typeof SURAT_JENIS)[number];
