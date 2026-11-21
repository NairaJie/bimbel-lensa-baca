export function hitungUsiaRingkas(tanggal: string): string | null {
  if (!tanggal) return null;
  const lahir = new Date(`${tanggal}T00:00:00`);
  if (Number.isNaN(lahir.getTime())) return null;
  const sekarang = new Date();
  if (lahir > sekarang) return null;

  let tahun = sekarang.getFullYear() - lahir.getFullYear();
  let bulan = sekarang.getMonth() - lahir.getMonth();
  if (sekarang.getDate() < lahir.getDate()) {
    bulan -= 1;
  }
  if (bulan < 0) {
    tahun -= 1;
    bulan += 12;
  }
  if (tahun < 0 || tahun > 18) return null;
  if (tahun === 0) return `${bulan} bulan`;
  return bulan > 0 ? `${tahun} tahun ${bulan} bulan` : `${tahun} tahun`;
}

export function formatTanggalIndo(tanggal: string): string {
  const d = new Date(`${tanggal}T00:00:00`);
  if (Number.isNaN(d.getTime())) return tanggal;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(d);
}

export function formatWaktuIndo(isoOrDate: string | Date): string {
  const d = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "long",
    timeStyle: "short",
  }).format(d);
}

export function validasiNomorHp(nilai: string): boolean {
  const bersih = nilai.replace(/[\s\-().]/g, "");
  return /^(\+?62|0)8\d{7,12}$/.test(bersih);
}

export function formatNomorHp(nilai: string): string {
  const punyaPlus = nilai.trimStart().startsWith("+");
  const digit = nilai.replace(/\D/g, "").slice(0, 15);
  if (!digit) return punyaPlus ? "+" : "";

  if (punyaPlus && digit.length < 2) {
    return `+${digit}`;
  }

  if (digit.startsWith("62")) {
    const isi = digit.slice(2, 14);
    const awalan = punyaPlus ? "+62" : "62";
    if (!isi) return awalan;
    if (isi.length <= 3) return `${awalan} ${isi}`;
    if (isi.length <= 7) return `${awalan} ${isi.slice(0, 3)}-${isi.slice(3)}`;
    return `${awalan} ${isi.slice(0, 3)}-${isi.slice(3, 7)}-${isi.slice(7)}`;
  }

  if (punyaPlus) return `+${digit}`;
  if (digit.length <= 4) return digit;
  if (digit.length <= 8) return `${digit.slice(0, 4)}-${digit.slice(4)}`;
  return `${digit.slice(0, 4)}-${digit.slice(4, 8)}-${digit.slice(8)}`;
}

export function keNomorWa(nilai: string): string {
  const digit = nilai.replace(/\D/g, "");
  if (digit.startsWith("0")) return `62${digit.slice(1)}`;
  if (digit.startsWith("62")) return digit;
  return `62${digit}`;
}

