"use client";

import { useState } from "react";
import { printSuratAction } from "@/app/actions/surat";

type Props = { id: string; jenis: string; pemohonNama: string; pemohonUnit: string; keperluan: string; sudahDiproses: boolean };

export function SuratPrintButton({ id, jenis, pemohonNama, pemohonUnit, keperluan, sudahDiproses }: Props) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function cetak() {
    setError("");
    const preview = window.open("", "_blank");
    if (!preview) {
      setError("Izinkan pop-up browser untuk membuka halaman cetak.");
      return;
    }
    preview.opener = null;
    const doc = preview.document;
    doc.title = jenis;
    doc.body.textContent = "Menyiapkan surat…";
    setPending(true);

    try {
      const result = await printSuratAction(id);
      if (!result.ok) {
        preview.close();
        setError(result.message);
        return;
      }
      const { nomor, tanggal, ketua } = result.letter;
      if (preview.closed) {
        setError("Jendela cetak sudah ditutup. Pilih Cetak ulang untuk membukanya lagi.");
        return;
      }
      const style = doc.createElement("style");
      style.textContent = "@page{size:A4;margin:25mm} body{max-width:170mm;margin:32px auto;padding:0 16px;background:white;color:black;font:12pt/1.55 Georgia,serif;overflow-wrap:anywhere} header{text-align:center;border-bottom:2px solid;margin-bottom:24px} h1{font-size:18pt;margin:0} .signature{margin:32px 0 0 55%;break-inside:avoid} @media print{body{margin:0;padding:0}button{display:none}}";
      doc.head.append(style);
      doc.body.replaceChildren();
      function add(parent: HTMLElement, tag: string, text: string) {
        const element = doc.createElement(tag);
        element.textContent = text;
        parent.append(element);
        return element;
      }
      const header = add(doc.body, "header", "");
      add(header, "p", "RUKUN TETANGGA 04 / RUKUN WARGA 02");
      add(header, "h1", jenis);
      add(header, "p", `Nomor: ${nomor}`);
      add(doc.body, "p", "Dengan ini Ketua RT 04 / RW 02 menerangkan bahwa:");
      add(doc.body, "p", `Nama: ${pemohonNama}`);
      add(doc.body, "p", `Alamat/Unit: ${pemohonUnit}`);
      add(doc.body, "p", `Keperluan: ${keperluan}`).style.whiteSpace = "pre-wrap";
      add(doc.body, "p", "Demikian surat ini dibuat untuk dipergunakan sebagaimana mestinya.");
      const signature = add(doc.body, "section", "");
      signature.className = "signature";
      add(signature, "p", `${tanggal}\nKetua RT 04 / RW 02`).style.whiteSpace = "pre-line";
      add(signature, "p", ketua).style.marginTop = "4em";
      const printAgain = doc.createElement("button");
      printAgain.type = "button";
      printAgain.textContent = "Cetak";
      printAgain.onclick = () => preview.print();
      doc.body.append(printAgain);
      preview.focus();
      preview.print();
    } catch {
      preview.close();
      setError("Surat tidak dapat dicetak. Silakan coba lagi.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-2">
      <button type="button" disabled={pending} onClick={cetak} className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
        {pending ? "Menyiapkan surat…" : sudahDiproses ? "Cetak ulang" : "Cetak"}
      </button>
      {error && <p role="alert" className="text-rose-700">{error}</p>}
    </div>
  );
}
