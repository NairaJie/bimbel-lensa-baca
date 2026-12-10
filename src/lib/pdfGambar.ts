// PDF dari satu atau beberapa gambar JPEG (satu gambar per halaman), tanpa pustaka tambahan.
// Dipakai poster QR (A5), jadwal kelas (A4 mendatar), dan nanti rapot/sertifikat.

export const KERTAS = {
  a5: { lebar: 419.53, tinggi: 595.28 }, // 148 × 210 mm dalam point
  a4: { lebar: 595.28, tinggi: 841.89 }, // 210 × 297 mm
  a4Mendatar: { lebar: 841.89, tinggi: 595.28 },
} as const;

export type HalamanJpeg = { jpegDataUrl: string; lebarPx: number; tinggiPx: number };

export function pdfDariJpeg(halaman: HalamanJpeg[], kertas: { lebar: number; tinggi: number }): Blob {
  if (halaman.length === 0) throw new Error("PDF butuh minimal satu halaman.");
  const enc = new TextEncoder();
  const bagian: Uint8Array[] = [];
  const posisi: number[] = [];
  let panjang = 0;
  const tambah = (x: string | Uint8Array) => {
    const b = typeof x === "string" ? enc.encode(x) : x;
    bagian.push(b);
    panjang += b.length;
  };
  const objek = (...isi: (string | Uint8Array)[]) => {
    posisi.push(panjang);
    tambah(`${posisi.length} 0 obj\n`);
    isi.forEach(tambah);
    tambah("\nendobj\n");
  };

  // Nomor objek: 1 katalog, 2 pages, lalu per halaman 3 objek (page, gambar, isi).
  const nomorPage = halaman.map((_, i) => 3 + i * 3);
  tambah("%PDF-1.4\n");
  objek("<< /Type /Catalog /Pages 2 0 R >>");
  objek(`<< /Type /Pages /Kids [${nomorPage.map((n) => `${n} 0 R`).join(" ")}] /Count ${halaman.length} >>`);
  halaman.forEach((h, i) => {
    const nPage = nomorPage[i];
    const jpeg = Uint8Array.from(atob(h.jpegDataUrl.split(",")[1]), (c) => c.charCodeAt(0));
    const isiHalaman = `q ${kertas.lebar} 0 0 ${kertas.tinggi} 0 0 cm /G Do Q`;
    objek(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${kertas.lebar} ${kertas.tinggi}] /Resources << /XObject << /G ${nPage + 1} 0 R >> >> /Contents ${nPage + 2} 0 R >>`,
    );
    objek(
      `<< /Type /XObject /Subtype /Image /Width ${h.lebarPx} /Height ${h.tinggiPx} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`,
      jpeg,
      "\nendstream",
    );
    objek(`<< /Length ${isiHalaman.length} >>\nstream\n${isiHalaman}\nendstream`);
  });

  const awalXref = panjang;
  tambah(`xref\n0 ${posisi.length + 1}\n0000000000 65535 f \n`);
  posisi.forEach((p) => tambah(`${String(p).padStart(10, "0")} 00000 n \n`));
  tambah(`trailer\n<< /Size ${posisi.length + 1} /Root 1 0 R >>\nstartxref\n${awalXref}\n%%EOF`);
  return new Blob(bagian as BlobPart[], { type: "application/pdf" });
}

export function unduhBlob(blob: Blob, nama: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nama;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
