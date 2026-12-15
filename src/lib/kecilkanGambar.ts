// Mengecilkan foto di browser sebelum diunggah. Hasilnya JPEG baru, jadi data lokasi di foto HP ikut hilang.
export async function kecilkanGambar(file: File, sisiMaks = 1600): Promise<Blob> {
  const galat = new Error("Gambar tidak bisa dibuka. Pakai foto JPG, PNG, atau tangkapan layar ya.");
  let bmp: ImageBitmap;
  try {
    bmp = await createImageBitmap(file);
  } catch {
    throw galat;
  }
  const skala = Math.min(1, sisiMaks / Math.max(bmp.width, bmp.height));
  const kanvas = document.createElement("canvas");
  kanvas.width = Math.max(1, Math.round(bmp.width * skala));
  kanvas.height = Math.max(1, Math.round(bmp.height * skala));
  const ctx = kanvas.getContext("2d");
  if (!ctx) throw galat;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, kanvas.width, kanvas.height);
  ctx.drawImage(bmp, 0, 0, kanvas.width, kanvas.height);
  bmp.close();
  const hasil = await new Promise<Blob | null>((r) => kanvas.toBlob(r, "image/jpeg", 0.85));
  if (!hasil) throw galat;
  return hasil;
}
