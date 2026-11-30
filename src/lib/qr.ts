// Generator QR Code Model 2 (ISO/IEC 18004) murni TypeScript, tanpa dependensi eksternal.
// Mendukung mode Byte (UTF-8), koreksi kesalahan Level M (~15%), versi 1 s.d. 10 (maks. 213 byte).

type InfoVersi = {
  kapasitasByte: number;
  ecPerBlok: number;
  grup1: [jumlahBlok: number, dataPerBlok: number];
  grup2?: [jumlahBlok: number, dataPerBlok: number];
};

// Tabel kapasitas dan blok Reed-Solomon untuk ECC Level M (versi 1..10).
const TABEL_M: Record<number, InfoVersi> = {
  1: { kapasitasByte: 14, ecPerBlok: 10, grup1: [1, 16] },
  2: { kapasitasByte: 26, ecPerBlok: 16, grup1: [1, 28] },
  3: { kapasitasByte: 42, ecPerBlok: 26, grup1: [1, 44] },
  4: { kapasitasByte: 62, ecPerBlok: 18, grup1: [2, 32] },
  5: { kapasitasByte: 84, ecPerBlok: 24, grup1: [2, 43] },
  6: { kapasitasByte: 106, ecPerBlok: 16, grup1: [4, 27] },
  7: { kapasitasByte: 122, ecPerBlok: 18, grup1: [4, 31] },
  8: { kapasitasByte: 152, ecPerBlok: 22, grup1: [2, 38], grup2: [2, 39] },
  9: { kapasitasByte: 180, ecPerBlok: 22, grup1: [3, 36], grup2: [2, 37] },
  10: { kapasitasByte: 213, ecPerBlok: 26, grup1: [4, 43], grup2: [1, 44] },
};

const KOORDINAT_ALIGNMENT: Record<number, number[]> = {
  1: [],
  2: [6, 18],
  3: [6, 22],
  4: [6, 26],
  5: [6, 30],
  6: [6, 34],
  7: [6, 22, 38],
  8: [6, 24, 42],
  9: [6, 26, 46],
  10: [6, 28, 50],
};

// Tabel logaritma dan eksponen untuk GF(256) dengan polinomial primitif 0x11d.
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
{
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_EXP[i + 255] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
}

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function polinomialGeneratorRs(derajat: number): Uint8Array {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < derajat; i++) {
    const next = new Uint8Array(poly.length + 1);
    const faktor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], faktor);
    }
    poly = next;
  }
  return poly;
}

function hitungEcReedSolomon(data: Uint8Array, ecJumlah: number): Uint8Array {
  const gen = polinomialGeneratorRs(ecJumlah);
  const res = new Uint8Array(ecJumlah);
  for (const byte of data) {
    const faktor = byte ^ res[0];
    res.copyWithin(0, 1);
    res[ecJumlah - 1] = 0;
    if (faktor !== 0) {
      for (let i = 0; i < ecJumlah; i++) {
        res[i] ^= gfMul(gen[i + 1], faktor);
      }
    }
  }
  return res;
}

function pilihVersi(panjangByte: number): number {
  for (let v = 1; v <= 10; v++) {
    if (panjangByte <= TABEL_M[v].kapasitasByte) return v;
  }
  throw new Error("Tautan terlalu panjang untuk kode QR (maksimal 213 byte).");
}

function susunAliranBit(bytes: Uint8Array, versi: number): Uint8Array {
  const info = TABEL_M[versi];
  const totalData =
    info.grup1[0] * info.grup1[1] + (info.grup2 ? info.grup2[0] * info.grup2[1] : 0);

  const bit: number[] = [];
  const dorongBit = (nilai: number, lebar: number) => {
    for (let i = lebar - 1; i >= 0; i--) bit.push((nilai >>> i) & 1);
  };

  // Mode Byte (0100) + panjang karakter (8 bit untuk versi 1..9, 16 bit untuk versi 10+).
  dorongBit(0b0100, 4);
  dorongBit(bytes.length, versi >= 10 ? 16 : 8);
  for (const b of bytes) dorongBit(b, 8);

  // Terminator maksimal 4 bit nol.
  const maksBit = totalData * 8;
  for (let i = 0; i < 4 && bit.length < maksBit; i++) bit.push(0);
  while (bit.length % 8 !== 0) bit.push(0);

  const codewords = new Uint8Array(totalData);
  for (let i = 0; i < bit.length / 8; i++) {
    let val = 0;
    for (let b = 0; b < 8; b++) val = (val << 1) | bit[i * 8 + b];
    codewords[i] = val;
  }
  const pad = [0xec, 0x11];
  for (let i = bit.length / 8, p = 0; i < totalData; i++, p = 1 - p) {
    codewords[i] = pad[p];
  }

  // Pisahkan ke blok data + hitung ECC masing-masing + interleave.
  const blokData: Uint8Array[] = [];
  const blokEc: Uint8Array[] = [];
  let offset = 0;
  const tambahGrup = ([jumlahBlok, ukuran]: [number, number]) => {
    for (let i = 0; i < jumlahBlok; i++) {
      const potongan = codewords.slice(offset, offset + ukuran);
      offset += ukuran;
      blokData.push(potongan);
      blokEc.push(hitungEcReedSolomon(potongan, info.ecPerBlok));
    }
  };
  tambahGrup(info.grup1);
  if (info.grup2) tambahGrup(info.grup2);

  const hasil: number[] = [];
  const maksDataBlok = Math.max(...blokData.map((b) => b.length));
  for (let col = 0; col < maksDataBlok; col++) {
    for (const b of blokData) if (col < b.length) hasil.push(b[col]);
  }
  for (let col = 0; col < info.ecPerBlok; col++) {
    for (const ec of blokEc) hasil.push(ec[col]);
  }
  return new Uint8Array(hasil);
}

function buatKanvas(ukuran: number) {
  // nilai: -1 belum diisi, 0 putih, 1 hitam; terkunci: modul fungsi yang tidak ikut di-mask.
  const modul = Array.from({ length: ukuran }, () => new Int8Array(ukuran).fill(-1));
  const fungsi = Array.from({ length: ukuran }, () => new Uint8Array(ukuran));
  const setFungsi = (r: number, c: number, gelap: boolean) => {
    modul[r][c] = gelap ? 1 : 0;
    fungsi[r][c] = 1;
  };
  return { modul, fungsi, setFungsi };
}

function gambarPolaFinder(setFungsi: (r: number, c: number, gelap: boolean) => void, r0: number, c0: number, ukuran: number) {
  for (let dr = -1; dr <= 7; dr++) {
    for (let dc = -1; dc <= 7; dc++) {
      const r = r0 + dr;
      const c = c0 + dc;
      if (r < 0 || c < 0 || r >= ukuran || c >= ukuran) continue;
      const diDalam = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
      const tepi = dr === 0 || dr === 6 || dc === 0 || dc === 6;
      const inti = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
      setFungsi(r, c, diDalam && (tepi || inti));
    }
  }
}

function gambarPolaAlignment(setFungsi: (r: number, c: number, gelap: boolean) => void, cr: number, cc: number) {
  for (let dr = -2; dr <= 2; dr++) {
    for (let dc = -2; dc <= 2; dc++) {
      const gelap = Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0);
      setFungsi(cr + dr, cc + dc, gelap);
    }
  }
}

function bchFormat(ecBits: number, mask: number): number {
  const data = (ecBits << 3) | mask;
  let rem = data << 10;
  for (let i = 14; i >= 10; i--) {
    if ((rem >>> i) & 1) rem ^= 0x537 << (i - 10);
  }
  return ((data << 10) | rem) ^ 0x5412;
}

function bchVersi(versi: number): number {
  let rem = versi << 12;
  for (let i = 17; i >= 12; i--) {
    if ((rem >>> i) & 1) rem ^= 0x1f25 << (i - 12);
  }
  return (versi << 12) | rem;
}

function tulisFormatDanVersi(
  setFungsi: (r: number, c: number, gelap: boolean) => void,
  ukuran: number,
  versi: number,
  mask: number,
) {
  // ECC Level M memiliki kode 2-bit = 0b00.
  const fmt = bchFormat(0b00, mask);
  for (let i = 0; i < 15; i++) {
    const bit = Boolean((fmt >>> i) & 1);
    // Salinan 1 (sekitar finder kiri atas)
    if (i < 6) setFungsi(i, 8, bit);
    else if (i < 8) setFungsi(i + 1, 8, bit);
    else if (i === 8) setFungsi(8, 7, bit);
    else setFungsi(8, 14 - i, bit);
    // Salinan 2 (bawah kiri & kanan atas)
    if (i < 8) setFungsi(8, ukuran - 1 - i, bit);
    else setFungsi(ukuran - 15 + i, 8, bit);
  }

  if (versi >= 7) {
    const verBits = bchVersi(versi);
    for (let i = 0; i < 18; i++) {
      const bit = Boolean((verBits >>> i) & 1);
      const r = Math.floor(i / 3);
      const c = ukuran - 11 + (i % 3);
      setFungsi(r, c, bit);
      setFungsi(c, r, bit);
    }
  }
}

function kondisiMask(mask: number, r: number, c: number): boolean {
  switch (mask) {
    case 0:
      return (r + c) % 2 === 0;
    case 1:
      return r % 2 === 0;
    case 2:
      return c % 3 === 0;
    case 3:
      return (r + c) % 3 === 0;
    case 4:
      return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5:
      return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6:
      return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    case 7:
      return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    default:
      return false;
  }
}

function skorPenalti(matriks: boolean[][]): number {
  const n = matriks.length;
  let skor = 0;

  // N1: deretan 5+ modul berwarna sama secara mendatar & menurun.
  for (let r = 0; r < n; r++) {
    let runH = 1;
    let runV = 1;
    for (let c = 1; c < n; c++) {
      if (matriks[r][c] === matriks[r][c - 1]) runH++;
      else {
        if (runH >= 5) skor += 3 + (runH - 5);
        runH = 1;
      }
      if (matriks[c][r] === matriks[c - 1][r]) runV++;
      else {
        if (runV >= 5) skor += 3 + (runV - 5);
        runV = 1;
      }
    }
    if (runH >= 5) skor += 3 + (runH - 5);
    if (runV >= 5) skor += 3 + (runV - 5);
  }

  // N2: blok 2x2 berwarna sama.
  for (let r = 0; r < n - 1; r++) {
    for (let c = 0; c < n - 1; c++) {
      const v = matriks[r][c];
      if (matriks[r][c + 1] === v && matriks[r + 1][c] === v && matriks[r + 1][c + 1] === v) skor += 3;
    }
  }

  // N3: pola mirip finder (1011101 + 4 putih di kiri atau kanan).
  const cekN3 = (ambil: (i: number) => boolean) => {
    for (let i = 0; i <= n - 11; i++) {
      const p1 =
        ambil(i) &&
        !ambil(i + 1) &&
        ambil(i + 2) &&
        ambil(i + 3) &&
        ambil(i + 4) &&
        !ambil(i + 5) &&
        ambil(i + 6) &&
        !ambil(i + 7) &&
        !ambil(i + 8) &&
        !ambil(i + 9) &&
        !ambil(i + 10);
      const p2 =
        !ambil(i) &&
        !ambil(i + 1) &&
        !ambil(i + 2) &&
        !ambil(i + 3) &&
        ambil(i + 4) &&
        !ambil(i + 5) &&
        ambil(i + 6) &&
        ambil(i + 7) &&
        ambil(i + 8) &&
        !ambil(i + 9) &&
        ambil(i + 10);
      if (p1 || p2) skor += 40;
    }
  };
  for (let i = 0; i < n; i++) {
    cekN3((j) => matriks[i][j]);
    cekN3((j) => matriks[j][i]);
  }

  // N4: keseimbangan proporsi modul gelap terhadap 50%.
  let gelap = 0;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (matriks[r][c]) gelap++;
  const persen = (gelap * 100) / (n * n);
  const k1 = Math.floor(Math.abs(Math.floor(persen / 5) * 5 - 50) / 5);
  const k2 = Math.floor(Math.abs(Math.ceil(persen / 5) * 5 - 50) / 5);
  skor += Math.min(k1, k2) * 10;

  return skor;
}

/** Menghasilkan matriks QR Code (true = hitam, false = putih) untuk teks UTF-8. */
export function buatMatriksQr(teks: string): boolean[][] {
  const bytes = new TextEncoder().encode(teks);
  const versi = pilihVersi(bytes.length);
  const ukuran = versi * 4 + 17;
  const codewords = susunAliranBit(bytes, versi);

  const { modul, fungsi, setFungsi } = buatKanvas(ukuran);

  // 1. Tiga finder + pemisah + timing + dark module + alignment + cadangan format/versi.
  gambarPolaFinder(setFungsi, 0, 0, ukuran);
  gambarPolaFinder(setFungsi, 0, ukuran - 7, ukuran);
  gambarPolaFinder(setFungsi, ukuran - 7, 0, ukuran);

  const pusat = KOORDINAT_ALIGNMENT[versi];
  for (const r of pusat) {
    for (const c of pusat) {
      if (modul[r][c] !== -1) continue;
      gambarPolaAlignment(setFungsi, r, c);
    }
  }

  for (let i = 8; i < ukuran - 8; i++) {
    setFungsi(6, i, i % 2 === 0);
    setFungsi(i, 6, i % 2 === 0);
  }
  setFungsi(ukuran - 8, 8, true); // Dark module wajib
  tulisFormatDanVersi(setFungsi, ukuran, versi, 0);

  // 2. Tempatkan bit data secara zig-zag dari kanan bawah ke kiri.
  let idxBit = 0;
  const totalBit = codewords.length * 8;
  let naik = true;
  for (let c = ukuran - 1; c > 0; c -= 2) {
    if (c === 6) c--;
    for (let step = 0; step < ukuran; step++) {
      const r = naik ? ukuran - 1 - step : step;
      for (let dc = 0; dc < 2; dc++) {
        const col = c - dc;
        if (fungsi[r][col]) continue;
        const val = idxBit < totalBit ? ((codewords[idxBit >>> 3] >>> (7 - (idxBit & 7))) & 1) : 0;
        modul[r][col] = val;
        idxBit++;
      }
    }
    naik = !naik;
  }

  // 3. Evaluasi 8 pola mask dan pilih penalti terendah.
  let terbaik: boolean[][] | null = null;
  let skorTerbaik = Infinity;
  for (let mask = 0; mask < 8; mask++) {
    const kandidat: boolean[][] = modul.map((baris, r) =>
      Array.from(baris, (v, c) => {
        const gelap = v === 1;
        return fungsi[r][c] ? gelap : kondisiMask(mask, r, c) ? !gelap : gelap;
      }),
    );
    tulisFormatDanVersi(
      (r, c, gelap) => {
        kandidat[r][c] = gelap;
      },
      ukuran,
      versi,
      mask,
    );
    const skor = skorPenalti(kandidat);
    if (skor < skorTerbaik) {
      skorTerbaik = skor;
      terbaik = kandidat;
    }
  }

  return terbaik!;
}

/** Mengubah matriks QR menjadi string SVG siap unduh/cetak dengan quiet zone 4 modul. */
export function buatSvgQr(matriks: boolean[][], quiet = 4): string {
  const total = matriks.length + quiet * 2;
  const jalur: string[] = [];
  for (let r = 0; r < matriks.length; r++) {
    for (let c = 0; c < matriks[r].length; c++) {
      if (matriks[r][c]) jalur.push(`M${c + quiet},${r + quiet}h1v1h-1z`);
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="#ffffff"/><path d="${jalur.join("")}" fill="#000000"/></svg>`;
}
