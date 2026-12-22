"use client";

import { useActionState, useState } from "react";
import { createSuratAction } from "@/app/actions/surat";
import type { ActionResult } from "@/app/actions/residents";
import { SURAT_JENIS } from "@/lib/surat-jenis";

const field = "mt-1 block w-full rounded-lg border border-slate-400 bg-white px-3 py-2 text-sm text-slate-900 [color-scheme:light]";

export function SuratForm() {
  const [keperluan, setKeperluan] = useState("");
  const [jenis, setJenis] = useState("");
  const [result, submit, pending] = useActionState<ActionResult | null, FormData>(async (_, data) => {
    try {
      const response = await createSuratAction(data);
      if (response.ok) {
        setKeperluan("");
        setJenis("");
      }
      return response;
    } catch {
      return { ok: false, message: "Pengajuan tidak dapat disimpan. Silakan coba lagi." };
    }
  }, null);

  return (
    <form action={submit} className="space-y-3 text-slate-900">
      <fieldset disabled={pending} className="space-y-3">
        <label className="block text-sm font-medium">
          Jenis surat
          <select name="jenis" required className={field} value={jenis} onChange={(e) => setJenis(e.target.value)}>
            <option value="" disabled>Pilih jenis surat</option>
            {SURAT_JENIS.map((value) => <option key={value}>{value}</option>)}
          </select>
        </label>
        <label className="block text-sm font-medium">
          Keperluan surat
          <textarea name="keperluan" required minLength={5} maxLength={1000} rows={3} className={field} value={keperluan} onChange={(e) => setKeperluan(e.target.value)} />
        </label>
        <button type="submit" className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Kirim ke Ketua RT</button>
      </fieldset>
      {pending && <p role="status" className="text-sm text-slate-600">Menyimpan…</p>}
      {!pending && result && <p role={result.ok ? "status" : "alert"} className={`text-sm ${result.ok ? "text-emerald-800" : "text-rose-700"}`}>{result.message}</p>}
    </form>
  );
}
