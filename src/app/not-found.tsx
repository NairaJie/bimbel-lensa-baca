import LumaErrorCard from "@/components/LumaErrorCard";

export default function NotFoundPage() {
  return (
    <LumaErrorCard
      lencana="Halaman tidak ditemukan (404)"
      judul="Maaf ya, halamannya belum ketemu..."
      pesan="Halaman yang dituju tidak ada atau sudah dipindahkan. Yuk kembali ke beranda Lensa Baca!"
    />
  );
}
