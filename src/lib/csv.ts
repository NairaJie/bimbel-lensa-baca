// Pembaca dan penulis CSV kecil (tanpa pustaka). Dipakai untuk impor dan ekspor daftar anak per kelas.

// Excel berbahasa Indonesia menyimpan CSV dengan pemisah titik koma; Google Sheets memakai koma. Deteksi dari baris pertama.
function deteksiPemisah(teks: string): string {
  const baris = teks.split(/\r?\n/).find((b) => b.trim() !== "" && !/^sep=/i.test(b)) ?? "";
  const hitung = (c: string) => baris.split(c).length - 1;
  const kandidat: [string, number][] = [
    [";", hitung(";")],
    [",", hitung(",")],
    ["\t", hitung("\t")],
  ];
  kandidat.sort((a, b) => b[1] - a[1]);
  return kandidat[0][1] > 0 ? kandidat[0][0] : ",";
}

export function bacaCsv(teksMentah: string): string[][] {
  let teks = teksMentah.replace(/^﻿/, "");
  // Baris "sep=;" (petunjuk untuk Excel) dilewati.
  teks = teks.replace(/^sep=.\r?\n/i, "");
  const pemisah = deteksiPemisah(teks);
  const hasil: string[][] = [];
  let baris: string[] = [];
  let sel = "";
  let dalamKutip = false;

  for (let i = 0; i < teks.length; i++) {
    const ch = teks[i];
    if (dalamKutip) {
      if (ch === '"') {
        if (teks[i + 1] === '"') {
          sel += '"';
          i++;
        } else dalamKutip = false;
      } else sel += ch;
    } else if (ch === '"') dalamKutip = true;
    else if (ch === pemisah) {
      baris.push(sel);
      sel = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && teks[i + 1] === "\n") i++;
      baris.push(sel);
      sel = "";
      hasil.push(baris);
      baris = [];
    } else sel += ch;
  }
  if (sel !== "" || baris.length > 0) {
    baris.push(sel);
    hasil.push(baris);
  }
  return hasil.filter((b) => b.some((x) => x.trim() !== ""));
}

// Sel yang diawali = + - @ diberi tanda kutip agar tidak dijalankan sebagai rumus saat dibuka di Excel/Sheets.
function amankanSel(nilai: string): string {
  const t = /^[=+\-@\t\r]/.test(nilai) ? `'${nilai}` : nilai;
  return `"${t.replace(/"/g, '""')}"`;
}

// Hasilnya siap diunduh: diawali BOM agar huruf tampil benar di Excel, dan baris "sep=;" agar Excel di komputer
// berbahasa apa pun memisahkan kolom dengan benar.
export function tulisCsv(baris: string[][]): string {
  const isi = baris.map((b) => b.map(amankanSel).join(";")).join("\r\n");
  return `﻿sep=;\r\n${isi}\r\n`;
}
