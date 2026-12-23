"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { LogoTulisan } from "@/components/BrandMark";
import { CentangGambar } from "@/components/CentangGambar";
import GantiSandiForm from "@/components/GantiSandiForm";
import { CapaianPerAspek, DonatStatus } from "@/components/GrafikAspek";
import GrafikProgres from "@/components/GrafikProgres";
import KonsultasiOrtu from "@/components/KonsultasiOrtu";
import MenuAsal from "@/components/MenuAsal";
import { AkordeonSidebar, KerangkaSidebar, TombolSidebarDesktop } from "@/components/KerangkaSidebarDesktop";
import ToastNotif, { useToastAntrean } from "@/components/ToastNotif";
import { KartuAngka } from "@/components/RingkasanRapot";
import { scrollKeAtasInstan } from "@/components/SmoothScroll";
import SppOrtu from "@/components/SppOrtu";
import TabPil from "@/components/TabPil";
import { PratinjauSertifikatLangsung } from "@/components/PratinjauSertifikat";
import { TombolUnduhSertifikat } from "@/components/TombolRapot";
import { kartu, pesanGalat } from "@/components/gayaAdmin";
import {
  batasBulan,
  daftarMingguBulan,
  formatHariTanggal,
  hariIniWib,
  mingguKeDariTanggal,
  PILIHAN_RENTANG_ABSENSI,
  type RentangRekap,
  rentangBawaan,
} from "@/lib/absensiTanggal";
import type { SesiOrtu } from "@/lib/auth";
import type { DataKonsultasiOrtu } from "@/lib/konsultasiStore";
import { formatRupiah } from "@/lib/konten";
import type { BerandaOrtu } from "@/lib/ortuStore";
import { linkWaLembaga } from "@/lib/pesanWa";
import { namaBulan, rentangBulan, tglSpp } from "@/lib/spp";
import type { DataSppOrtu } from "@/lib/sppStore";

type MenuOrtu = "ringkasan" | "absensi" | "rapot" | "perkembangan" | "konsultasi" | "spp" | "sertifikat" | "akun";

function pantauHash(ubah: () => void) {
  window.addEventListener("hashchange", ubah);
  return () => window.removeEventListener("hashchange", ubah);
}

function inisialNama(nama: string): string {
  const bagian = nama.trim().split(/\s+/);
  if (!bagian[0]) return "?";
  if (bagian.length === 1) return bagian[0].slice(0, 1).toUpperCase();
  return `${bagian[0][0]}${bagian[1][0]}`.toUpperCase();
}

function tgl(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, d)));
}

function labelStatusAnak(status: BerandaOrtu["status"]): string {
  switch (status) {
    case "aktif":
      return "Sedang belajar";
    case "lulus":
      return "Sudah lulus";
    case "nonaktif":
      return "Berhenti sementara";
    case "keluar":
      return "Tidak aktif";
  }
}

export default function OrtuDashboard({
  initialData,
  initialKonsultasi,
  initialSpp,
  sesi,
}: {
  initialData: BerandaOrtu;
  initialKonsultasi: DataKonsultasiOrtu;
  initialSpp: DataSppOrtu;
  sesi: Pick<SesiOrtu, "nama" | "username">;
}) {
  const router = useRouter();
  const [data, setData] = useState<BerandaOrtu>(initialData);
  const [konsultasi, setKonsultasi] = useState(initialKonsultasi);
  const [spp, setSpp] = useState(initialSpp);
  const [menuDipilih, setMenuAktif] = useState<MenuOrtu | null>(null);
  // Tautan di pesan WA (/ortu#spp, /ortu#konsultasi) langsung membuka menunya.
  const tanda = useSyncExternalStore(pantauHash, () => window.location.hash.slice(1), () => "");
  const [sidebarMobile, setSidebarMobile] = useState(false);
  const [sidebarDesktop, setSidebarDesktop] = useState(true);
  const [grupTerbuka, setGrupTerbuka] = useState<Record<string, boolean>>({
    belajar: true,
    layanan: true,
    pengaturan: true,
    tautan: false,
  });
  const [notifDropdown, setNotifDropdown] = useState(false);
  const notifBtnRef = useRef<HTMLButtonElement>(null);
  const { toasts, tambahToast, tutupToast } = useToastAntrean();
  const sedangSyncRef = useRef(false);
  const prevSnapshotRef = useRef<{
    spp: Map<string, { status: string; bulan: string; nominal: number; telat: boolean; alasan: string | null }>;
    konsultasi: Map<string, { status: string; pengajar: string; alasan: string | null }>;
    rapot: Map<string, { periode: string; tercapai: number; total: number }>;
    sertifikatNomor: string | null;
  }>({
    spp: new Map(
      initialSpp.items.map((t) => [t.id, { status: t.status, bulan: t.bulan, nominal: t.nominal, telat: t.telat, alasan: t.alasan }]),
    ),
    konsultasi: new Map(
      initialKonsultasi.items.map((k) => [k.id, { status: k.status, pengajar: k.pengajar, alasan: k.alasan }]),
    ),
    rapot: new Map(
      initialData.rapot.map((r) => [r.id, { periode: r.periode, tercapai: r.ringkas.tercapai, total: r.ringkas.total }]),
    ),
    sertifikatNomor: initialData.sertifikat?.nomor ?? null,
  });
  const [refreshing, setRefreshing] = useState(false);
  const [keluarSibuk, setKeluarSibuk] = useState(false);
  const [pesanError, setPesanError] = useState("");

  const terbaru = data.rapot[0] ?? null;
  const rapotBaru = useMemo(() => data.rapot.filter((r) => r.baru), [data.rapot]);
  const jumlahTercapaiAkhir = terbaru ? terbaru.ringkas.tercapai : 0;
  const jumlahTotalAkhir = terbaru ? terbaru.ringkas.total : 0;

  // Menu hanya muncul bila ada isinya: alumni tidak perlu melihat SPP atau konsultasi yang kosong.
  const adaSpp = spp.items.length > 0 || (spp.berjalan && data.status === "aktif");
  const adaKonsultasi = data.status === "aktif" || konsultasi.items.length > 0;
  const menuTautan: MenuOrtu = tanda === "spp" && adaSpp ? "spp" : tanda === "konsultasi" && adaKonsultasi ? "konsultasi" : "ringkasan";
  const menuAktif = menuDipilih ?? menuTautan;
  const sppBelum = spp.items.filter((t) => t.status === "belum");
  const sppTelat = sppBelum.filter((t) => t.telat);
  const sppMenunggu = spp.items.filter((t) => t.status === "menunggu");
  const totalSppBelum = sppBelum.reduce((n, t) => n + t.nominal, 0);
  const perluJawab = konsultasi.items.find((k) => k.status === "menunggu_ortu") ?? null;
  // Pengingat SPP (UC-B05): mulai H-7, atau peringatan bila sudah lewat jatuh tempo.
  const pengingatSpp =
    sppBelum.length === 0
      ? null
      : sppTelat.length > 0
        ? `SPP ${sppTelat.map((t) => namaBulan(t.bulan)).reverse().join(", ")} sudah lewat jatuh tempo. Mohon segera dibayar ya.`
        : `SPP ${namaBulan(sppBelum[0].bulan)} ${formatRupiah(sppBelum[0].nominal)} jatuh tempo ${sppBelum[0].sisaHari === 0 ? "hari ini" : `${sppBelum[0].sisaHari} hari lagi`}.`;

  const infoNotif = (() => {
    const daftar: { id: string; badge: string; badgeTone: string; judul: string; pesan: string; tujuan: MenuOrtu }[] = [];
    if (pengingatSpp) {
      daftar.push({
        id: "spp",
        badge: sppTelat.length > 0 ? "Harus Bayar SPP · Telat" : "Harus Bayar SPP",
        badgeTone: sppTelat.length > 0 ? "bg-pink text-[#b4235a]" : "bg-lemon text-ink",
        judul: pengingatSpp,
        pesan: "Buka menu Pembayaran SPP untuk memilih cara bayar dan mengirim bukti.",
        tujuan: "spp",
      });
    } else if (sppMenunggu.length > 0) {
      daftar.push({
        id: "spp-menunggu",
        badge: "SPP Dicek",
        badgeTone: "bg-lilac text-violet-dark",
        judul: `Bukti pembayaran SPP ${rentangBulan(sppMenunggu.map((t) => t.bulan).reverse())} sedang dicek`,
        pesan: "Admin akan mengonfirmasi setelah memeriksa bukti bayar.",
        tujuan: "spp",
      });
    }
    if (perluJawab) {
      daftar.push({
        id: `konsultasi-${perluJawab.id}`,
        badge: "Konsultasi",
        badgeTone: "bg-lilac text-violet",
        judul: "Guru mengajukan jadwal konsultasi",
        pesan: "Buka menu Konsultasi untuk menjawab.",
        tujuan: "konsultasi",
      });
    }
    for (const r of rapotBaru) {
      daftar.push({
        id: `rapot-${r.id}`,
        badge: "Rapot Baru",
        badgeTone: "bg-pink text-[#b4235a]",
        judul: `Rapot ${r.periode} sudah terbit`,
        pesan: `${data.namaPanggilan} mencapai ${r.ringkas.tercapai} dari ${r.ringkas.total} kemampuan.`,
        tujuan: "rapot",
      });
    }
    if (data.sertifikat) {
      daftar.push({
        id: "sertifikat-terbit",
        badge: "Kelulusan",
        badgeTone: "bg-lemon text-ink",
        judul: `Sertifikat ${data.sertifikat.nomor} siap diunduh`,
        pesan: `Lulus pada ${tgl(data.sertifikat.tanggalLulus)}. Buka menu Sertifikat untuk mengunduh PDF.`,
        tujuan: "sertifikat",
      });
    }
    if (data.sisaHariAkses !== null && data.sisaHariAkses <= 30 && data.aksesSampai) {
      daftar.push({
        id: "batas-akses",
        badge: "Pengingat",
        badgeTone: "bg-lemon text-ink",
        judul: `Akses akun berakhir ${tgl(data.aksesSampai)}`,
        pesan: "Unduh rapot dan sertifikat sebelum masa akses alumni berakhir.",
        tujuan: "akun",
      });
    }
    return daftar;
  })();

  const sinkronLive = useCallback(async () => {
    if (sedangSyncRef.current) return;
    sedangSyncRef.current = true;
    try {
      const [res, resKonsultasi, resSpp] = await Promise.all(
        ["beranda", "konsultasi", "spp"].map((x) => fetch(`/api/ortu/${x}`, { cache: "no-store" })),
      );
      if (res.status === 401 || resKonsultasi.status === 401 || resSpp.status === 401) {
        router.replace("/masuk");
        router.refresh();
        return;
      }
      const prev = prevSnapshotRef.current;

      if (resSpp.ok) {
        const baruSpp = (await resSpp.json()) as DataSppOrtu;
        for (const t of baruSpp.items) {
          const lama = prev.spp.get(t.id);
          if (t.status === "lunas" && lama?.status !== "lunas") {
            tambahToast({
              badge: "SPP Lunas",
              nada: "sukses",
              judul: `Pembayaran SPP ${namaBulan(t.bulan)} Lunas!`,
              pesan: `Pembayaran ${formatRupiah(t.nominal)} sudah dikonfirmasi oleh admin.`,
              aksiLabel: "Lihat SPP",
              onAksi: () => {
                setMenuAktif("spp");
                setSidebarMobile(false);
                scrollKeAtasInstan();
              },
            });
          } else if (t.status === "belum" && (!lama || lama.status === "menunggu")) {
            const ditolak = lama?.status === "menunggu";
            tambahToast({
              badge: ditolak ? "Perlu Diperbaiki" : t.telat ? "SPP Telat" : "Tagihan SPP",
              nada: t.telat || ditolak ? "penting" : "peringatan",
              judul: ditolak ? `Bukti SPP ${namaBulan(t.bulan)} perlu diperbaiki` : `Tagihan SPP ${namaBulan(t.bulan)}`,
              pesan: ditolak
                ? t.alasan || "Silakan periksa dan kirim ulang bukti pembayaran."
                : `Tagihan ${formatRupiah(t.nominal)} harus dibayar.`,
              aksiLabel: "Bayar SPP",
              onAksi: () => {
                setMenuAktif("spp");
                setSidebarMobile(false);
                scrollKeAtasInstan();
              },
            });
          }
        }
        prev.spp = new Map(
          baruSpp.items.map((t) => [t.id, { status: t.status, bulan: t.bulan, nominal: t.nominal, telat: t.telat, alasan: t.alasan }]),
        );
        setSpp(baruSpp);
      }

      if (resKonsultasi.ok) {
        const baruKonsul = (await resKonsultasi.json()) as DataKonsultasiOrtu;
        for (const k of baruKonsul.items) {
          const lama = prev.konsultasi.get(k.id);
          if (lama?.status === k.status) continue;
          if (k.status === "menunggu_ortu") {
            tambahToast({
              badge: "Konsultasi",
              nada: "info",
              judul: "Guru mengajukan jadwal konsultasi",
              pesan: `Jadwal bersama ${k.pengajar}. Buka menu Konsultasi untuk menjawab.`,
              aksiLabel: "Jawab",
              onAksi: () => {
                setMenuAktif("konsultasi");
                setSidebarMobile(false);
                scrollKeAtasInstan();
              },
            });
          } else if (k.status === "disetujui") {
            tambahToast({
              badge: "Konsultasi Disetujui",
              nada: "sukses",
              judul: "Jadwal konsultasi disetujui!",
              pesan: `Pertemuan konsultasi bersama ${k.pengajar} sudah terkonfirmasi.`,
              aksiLabel: "Lihat",
              onAksi: () => {
                setMenuAktif("konsultasi");
                setSidebarMobile(false);
                scrollKeAtasInstan();
              },
            });
          } else if (k.status === "selesai") {
            tambahToast({
              badge: "Konsultasi Selesai",
              nada: "sukses",
              judul: "Konsultasi selesai",
              pesan: `Catatan hasil konsultasi bersama ${k.pengajar} sudah tersedia.`,
              aksiLabel: "Lihat",
              onAksi: () => {
                setMenuAktif("konsultasi");
                setSidebarMobile(false);
                scrollKeAtasInstan();
              },
            });
          } else if (k.status === "ditolak" || k.status === "dibatalkan") {
            tambahToast({
              badge: "Konsultasi",
              nada: "peringatan",
              judul: k.status === "ditolak" ? "Jadwal konsultasi ditolak" : "Jadwal konsultasi dibatalkan",
              pesan: k.alasan || "Silakan cek status terbaru di menu Konsultasi.",
              aksiLabel: "Lihat",
              onAksi: () => {
                setMenuAktif("konsultasi");
                setSidebarMobile(false);
                scrollKeAtasInstan();
              },
            });
          }
        }
        prev.konsultasi = new Map(
          baruKonsul.items.map((k) => [k.id, { status: k.status, pengajar: k.pengajar, alasan: k.alasan }]),
        );
        setKonsultasi(baruKonsul);
      }

      if (res.ok) {
        const baru = (await res.json()) as (BerandaOrtu & { error?: string }) | null;
        if (baru && !("error" in baru)) {
          for (const r of baru.rapot) {
            const lama = prev.rapot.get(r.id);
            if (!lama) {
              tambahToast({
                badge: "Rapot Baru",
                nada: "sukses",
                judul: `Rapot ${r.periode} sudah terbit!`,
                pesan: `${baru.namaPanggilan} mencapai ${r.ringkas.tercapai} dari ${r.ringkas.total} kemampuan.`,
                aksiLabel: "Lihat Rapot",
                onAksi: () => {
                  setMenuAktif("rapot");
                  setSidebarMobile(false);
                  scrollKeAtasInstan();
                },
              });
            } else if (lama.tercapai !== r.ringkas.tercapai || lama.total !== r.ringkas.total) {
              tambahToast({
                badge: "Perkembangan",
                nada: "info",
                judul: `Perkembangan ${r.periode} diperbarui`,
                pesan: `Capaian ${baru.namaPanggilan}: ${r.ringkas.tercapai}/${r.ringkas.total} kemampuan tercapai.`,
                aksiLabel: "Lihat",
                onAksi: () => {
                  setMenuAktif("perkembangan");
                  setSidebarMobile(false);
                  scrollKeAtasInstan();
                },
              });
            }
          }
          const nomorBaru = baru.sertifikat?.nomor ?? null;
          if (nomorBaru && nomorBaru !== prev.sertifikatNomor) {
            tambahToast({
              badge: "Kelulusan",
              nada: "sukses",
              judul: "Sertifikat kelulusan terbit!",
              pesan: `Selamat! Sertifikat ${nomorBaru} sudah siap diunduh.`,
              aksiLabel: "Lihat Sertifikat",
              onAksi: () => {
                setMenuAktif("sertifikat");
                setSidebarMobile(false);
                scrollKeAtasInstan();
              },
            });
          }
          prev.rapot = new Map(
            baru.rapot.map((r) => [r.id, { periode: r.periode, tercapai: r.ringkas.tercapai, total: r.ringkas.total }]),
          );
          prev.sertifikatNomor = nomorBaru;
          setData(baru);
        }
      }
    } catch {
      // Biarkan diam saat sinkronisasi latar belakang gagal sesaat.
    } finally {
      sedangSyncRef.current = false;
    }
  }, [router, tambahToast]);

  useEffect(() => {
    const saatAktif = () => {
      if (document.visibilityState === "visible") void sinkronLive();
    };
    const timer = setInterval(saatAktif, 30000);
    window.addEventListener("focus", saatAktif);
    document.addEventListener("visibilitychange", saatAktif);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", saatAktif);
      document.removeEventListener("visibilitychange", saatAktif);
    };
  }, [sinkronLive]);

  async function muatUlang() {
    setRefreshing(true);
    setPesanError("");
    try {
      await sinkronLive();
    } catch {
      setPesanError("Gagal terhubung ke server.");
    } finally {
      setRefreshing(false);
    }
  }

  async function logout() {
    setKeluarSibuk(true);
    await fetch("/api/masuk/keluar", { method: "POST" }).catch(() => undefined);
    router.replace("/masuk");
    router.refresh();
  }

  function pilihMenu(menu: MenuOrtu) {
    setMenuAktif(menu);
    setSidebarMobile(false);
    setNotifDropdown(false);
    scrollKeAtasInstan();
  }

  function tutupSidebar() {
    setSidebarMobile(false);
    setSidebarDesktop(false);
  }

  const semuaMenu: {
    id: MenuOrtu;
    grup: "utama" | "belajar" | "layanan" | "pengaturan";
    label: string;
    jumlah?: number | string;
    badgeTone?: string;
    ikon: React.ReactNode;
  }[] = [
    {
      id: "ringkasan",
      grup: "utama",
      label: "Ringkasan",
      ikon: (
        <svg viewBox="0 0 20 20" aria-hidden>
          <path d="M3 3h6v6H3V3zm8 0h6v6h-6V3zM3 11h6v6H3v-6zm8 0h6v6h-6v-6z" fill="currentColor" />
        </svg>
      ),
    },
    {
      id: "absensi",
      grup: "belajar",
      label: "Absensi Anak",
      jumlah: data.absensi.persenHadir !== null ? `${data.absensi.persenHadir}%` : undefined,
      badgeTone: "bg-lilac text-muted",
      ikon: (
        <svg viewBox="0 0 20 20" aria-hidden>
          <rect x="3.5" y="3" width="13" height="14.5" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <path d="M7 2.5v2M13 2.5v2M6.8 9.2l1.6 1.6 4.8-4.2M6.8 14h6.4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
    },
    {
      id: "rapot",
      grup: "belajar",
      label: "Rapot Digital",
      jumlah: rapotBaru.length > 0 ? `${rapotBaru.length} baru` : data.rapot.length || undefined,
      badgeTone: rapotBaru.length > 0 ? "bg-violet text-white" : "bg-lilac text-muted",
      ikon: (
        <svg viewBox="0 0 20 20" aria-hidden>
          <path
            d="M4 3h9l3 3v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zm2 5h8M6 11h8M6 14h5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ),
    },
    {
      id: "perkembangan",
      grup: "belajar",
      label: "Perkembangan",
      ikon: (
        <svg viewBox="0 0 20 20" aria-hidden>
          <path
            d="M3 15.5h14M4.5 13l3.5-3.5 3 2.5 4.5-5.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ),
    },
    {
      id: "sertifikat",
      grup: "belajar",
      label: "Sertifikat",
      jumlah: data.sertifikat ? "Terbit" : undefined,
      badgeTone: "bg-lilac text-muted",
      ikon: (
        <svg viewBox="0 0 20 20" aria-hidden>
          <circle cx="10" cy="8" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <path d="M7.5 12l-1 5 3.5-2 3.5 2-1-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      ),
    },
    {
      id: "konsultasi",
      grup: "layanan",
      label: "Konsultasi",
      jumlah: perluJawab ? "Jawab" : undefined,
      badgeTone: "bg-violet text-white",
      ikon: (
        <svg viewBox="0 0 20 20" aria-hidden>
          <path d="M3 4.5h9v6.5H7L4.5 13v-2H3V4.5z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M14.5 8H17v6.5h-1.5v2L13 14.5H8.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
    },
    {
      id: "spp",
      grup: "layanan",
      label: "Pembayaran SPP",
      jumlah: sppTelat.length > 0 ? "Telat" : sppBelum.length || undefined,
      badgeTone: sppTelat.length > 0 ? "bg-violet text-white" : "bg-lilac text-muted",
      ikon: (
        <svg viewBox="0 0 20 20" aria-hidden>
          <rect x="2.5" y="4.5" width="15" height="11" rx="2" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <path d="M2.5 8.5h15M5.5 12.5h3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      ),
    },
    {
      id: "akun",
      grup: "pengaturan",
      label: "Akun & Sandi",
      ikon: (
        <svg viewBox="0 0 20 20" aria-hidden>
          <circle cx="10" cy="6.5" r="3" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <path d="M4 17c0-3 2.7-5 6-5s6 2 6 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      ),
    },
  ];

  const navMenu = semuaMenu.filter((m) => (m.id === "spp" ? adaSpp : m.id === "konsultasi" ? adaKonsultasi : true));

  const kelompokMenu = [
    { id: "utama", judul: null, menu: navMenu.filter((m) => m.grup === "utama") },
    { id: "belajar", judul: "Belajar & Rapot", menu: navMenu.filter((m) => m.grup === "belajar") },
    { id: "layanan", judul: "Konsultasi & SPP", menu: navMenu.filter((m) => m.grup === "layanan") },
    { id: "pengaturan", judul: "Pengaturan", menu: navMenu.filter((m) => m.grup === "pengaturan") },
  ].filter((k) => k.menu.length > 0);

  const judulHalaman: Record<MenuOrtu, { judul: string; subjudul: string }> = {
    ringkasan: {
      judul: `Halo, Ayah & Bunda ${data.namaPanggilan}`,
      subjudul: "Ringkasan perkembangan belajar, kehadiran, rapot terbaru, dan status kelas Ananda.",
    },
    absensi: {
      judul: `Absensi ${data.namaPanggilan}`,
      subjudul: "Catatan kehadiran belajar Ananda (Hadir, Tidak Hadir, Izin).",
    },
    rapot: {
      judul: "Rapot Digital",
      subjudul: "Lihat rapot terbaru dan riwayat rapot setiap periode belajar.",
    },
    perkembangan: {
      judul: `Perkembangan ${data.namaPanggilan}`,
      subjudul: "Grafik capaian per periode dan daftar kemampuan yang sudah dikuasai.",
    },
    sertifikat: {
      judul: "Sertifikat Kelulusan",
      subjudul: "Status kelulusan dan unduh sertifikat digital resmi Lensa Baca.",
    },
    konsultasi: {
      judul: "Konsultasi",
      subjudul: "Ajukan dan jawab jadwal bertemu guru di bimbel.",
    },
    spp: {
      judul: "Pembayaran SPP",
      subjudul: "Lihat tagihan, kirim bukti bayar, dan riwayat pembayaran.",
    },
    akun: {
      judul: "Akun & Kata Sandi",
      subjudul: "Informasi akun orang tua dan pengaturan kata sandi masuk.",
    },
  };

  function renderSidebarContent() {
    const itemKelas = (aktif: boolean) =>
      `flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-sm font-medium transition-all duration-200 hover:translate-x-0.5 [&_svg]:h-4 [&_svg]:w-4 ${
        aktif ? "bg-sorot font-semibold text-violet" : "text-muted hover:bg-lilac-soft hover:text-ink"
      }`;

    return (
      <div className="flex h-full flex-col overflow-y-auto overscroll-contain px-3 py-4" data-lenis-prevent>
        <div className="flex items-center justify-between gap-2 px-1">
          <LogoTulisan className="h-11" />
          <button
            type="button"
            onClick={tutupSidebar}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors hover:bg-lilac-soft hover:text-ink"
            aria-label="Tutup sidebar"
            title="Tutup sidebar"
          >
            <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden>
              <path d="M12.5 5l-5 5 5 5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>

        <nav className="mt-5 space-y-0.5" aria-label="Navigasi Orang Tua">
          {kelompokMenu.map((k) => {
            if (!k.judul) {
              return k.menu.map((nav) => (
                <button key={nav.id} type="button" onClick={() => pilihMenu(nav.id)} className={itemKelas(menuAktif === nav.id)}>
                  <span className="flex items-center gap-2.5">
                    {nav.ikon}
                    <span>{nav.label}</span>
                  </span>
                </button>
              ));
            }
            const adaAktif = k.menu.some((m) => m.id === menuAktif);
            const terbuka = grupTerbuka[k.id] ?? true;
            return (
              <div key={k.id} className="pt-1">
                <button
                  type="button"
                  onClick={() => setGrupTerbuka((g) => ({ ...g, [k.id]: !terbuka }))}
                  aria-expanded={terbuka}
                  className={`mt-3 flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-[11px] font-semibold uppercase tracking-wider transition-colors hover:bg-lilac-soft ${
                    adaAktif && !terbuka ? "text-violet" : "text-muted"
                  }`}
                >
                  <span>{k.judul}</span>
                  <svg viewBox="0 0 20 20" className={`h-3.5 w-3.5 transition-transform ${terbuka ? "rotate-180" : ""}`} aria-hidden>
                    <path d="M5 8l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
                <AkordeonSidebar terbuka={terbuka}>
                  <div className="mt-0.5 space-y-0.5">
                    {k.menu.map((nav) => {
                      const aktif = menuAktif === nav.id;
                      return (
                        <button key={nav.id} type="button" onClick={() => pilihMenu(nav.id)} className={itemKelas(aktif)}>
                          <span className="flex items-center gap-2.5">
                            {nav.ikon}
                            <span>{nav.label}</span>
                          </span>
                          {nav.jumlah !== undefined && (
                            <span
                              className={`min-w-5 rounded-full px-1.5 py-px text-center text-[11px] font-semibold ${
                                nav.badgeTone
                              }`}
                            >
                              {nav.jumlah}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </AkordeonSidebar>
              </div>
            );
          })}

          <div className="pt-1">
            <button
              type="button"
              onClick={() => setGrupTerbuka((g) => ({ ...g, tautan: !g.tautan }))}
              aria-expanded={Boolean(grupTerbuka.tautan)}
              className="mt-3 flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-[11px] font-semibold uppercase tracking-wider text-muted transition-colors hover:bg-lilac-soft"
            >
              <span>Tautan cepat</span>
              <svg viewBox="0 0 20 20" className={`h-3.5 w-3.5 transition-transform ${grupTerbuka.tautan ? "rotate-180" : ""}`} aria-hidden>
                <path d="M5 8l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <AkordeonSidebar terbuka={Boolean(grupTerbuka.tautan)}>
              <div className="mt-0.5 space-y-0.5">
                <Link href="/" target="_blank" className={`${itemKelas(false)} !justify-start gap-2.5 font-medium`}>
                  <svg viewBox="0 0 20 20" aria-hidden>
                    <path d="M3 9.5L10 4l7 5.5V17h-5v-4.5H8V17H3V9.5z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                  </svg>
                  Website Utama
                </Link>
                <a href={linkWaLembaga()} target="_blank" rel="noopener noreferrer" className={`${itemKelas(false)} !justify-start gap-2.5 font-medium`}>
                  <svg viewBox="0 0 20 20" aria-hidden>
                    <path
                      d="M17 9.8a7 7 0 0 1-10.3 6.1L3 17l1.2-3.6A7 7 0 1 1 17 9.8z"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinejoin="round"
                    />
                  </svg>
                  Hubungi Admin
                </a>
              </div>
            </AkordeonSidebar>
          </div>
        </nav>

        <div className="mt-auto pt-4">
          <div className="flex items-center gap-2.5 rounded-lg border border-garis p-2">
            <button
              type="button"
              onClick={() => pilihMenu("akun")}
              title="Buka Akun & Kata Sandi"
              className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-lg text-left hover:opacity-80"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-violet font-display text-xs font-semibold text-white">
                {inisialNama(data.namaAnak)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-semibold text-ink">{sesi.nama}</span>
                <span className="block truncate text-[11px] text-muted">Orang Tua · {sesi.username}</span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              disabled={keluarSibuk}
              title="Keluar dari akun"
              aria-label="Keluar dari akun"
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors hover:bg-pink hover:text-[#b4235a] disabled:opacity-60"
            >
              <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden>
                <path d="M8 4H4v12h4M12 6l4 4-4 4M16 10H8" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
    <KerangkaSidebar
      sidebarMobile={sidebarMobile}
      onTutupMobile={() => setSidebarMobile(false)}
      sidebarDesktop={sidebarDesktop}
      kontenSidebar={renderSidebarContent()}
    >
      {/* Topbar Workspace */}
      <header className="sticky top-0 z-20 flex items-center justify-between gap-2 border-b border-garis bg-paper/90 px-3 py-2.5 backdrop-blur-sm sm:gap-3 sm:px-6 lg:px-8 print:hidden">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => setSidebarMobile(true)}
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-garis bg-white text-ink hover:bg-lilac-soft lg:hidden"
            aria-label="Buka sidebar"
          >
            <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden>
              <path d="M3 6h14M3 10h14M3 14h14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
          </button>
          <TombolSidebarDesktop terbuka={sidebarDesktop} onToggle={() => setSidebarDesktop((v) => !v)} />
            <div className="min-w-0">
              <h1 className="truncate font-display text-lg font-semibold leading-tight text-ink sm:text-xl md:text-2xl">
                {judulHalaman[menuAktif].judul}
              </h1>
              <p className="hidden truncate text-xs text-muted md:block md:text-sm">{judulHalaman[menuAktif].subjudul}</p>
            </div>
          </div>

          <div className="relative flex shrink-0 items-center gap-2 sm:gap-2.5">
            <button
              ref={notifBtnRef}
              type="button"
              onClick={() => setNotifDropdown((prev) => !prev)}
              className="relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-garis bg-white text-ink transition-colors hover:bg-lilac-soft"
              aria-label={`Pemberitahuan (${infoNotif.length})`}
              aria-expanded={notifDropdown}
            >
              <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden>
                <path
                  d="M10 3a4.5 4.5 0 0 0-4.5 4.5v2.9L4 13v1h12v-1l-1.5-2.6V7.5A4.5 4.5 0 0 0 10 3z"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinejoin="round"
                />
                <path
                  d="M8.2 15.5a2 2 0 0 0 3.6 0"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                />
              </svg>
              {infoNotif.length > 0 && (
                <span className="absolute -right-1.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-violet px-1 text-[10px] font-semibold text-white">
                  {infoNotif.length > 9 ? "9+" : infoNotif.length}
                </span>
              )}
            </button>

            {notifDropdown && (
              <button
                type="button"
                aria-label="Tutup panel pemberitahuan"
                onClick={() => setNotifDropdown(false)}
                className="fixed inset-0 z-40 bg-ink/20 sm:bg-transparent"
              />
            )}
            <MenuAsal
              terbuka={notifDropdown}
              asal="atas-kanan"
              jangkarRef={notifBtnRef}
              className="lapis fixed inset-x-3 top-16 z-50 rounded-card bg-white p-4 sm:inset-x-auto sm:absolute sm:right-0 sm:top-full sm:mt-3 sm:w-96"
            >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-display text-lg font-semibold text-ink">Pemberitahuan ({infoNotif.length})</p>
                  </div>

                  {infoNotif.length === 0 ? (
                    <p className="mt-4 rounded-panel bg-lilac-soft p-4 text-center text-xs text-muted">
                      Belum ada pemberitahuan baru.
                    </p>
                  ) : (
                    <ul className="mt-3 max-h-[60vh] space-y-2 overflow-y-auto pr-1 sm:max-h-80">
                      {infoNotif.map((n) => (
                        <li key={n.id}>
                          <button
                            type="button"
                            onClick={() => pilihMenu(n.tujuan)}
                            className="w-full cursor-pointer rounded-panel bg-lemon/35 p-3 text-left transition-colors hover:bg-lemon/55"
                          >
                            <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${n.badgeTone}`}>
                              {n.badge}
                            </span>
                            <p className="mt-1.5 text-xs font-semibold text-ink">{n.judul}</p>
                            <p className="mt-0.5 text-[11px] leading-relaxed text-muted">{n.pesan}</p>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
            </MenuAsal>

            <button
              type="button"
              onClick={() => void muatUlang()}
              disabled={refreshing}
              aria-label="Muat ulang data"
              className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-garis bg-white px-2.5 text-xs font-medium text-ink hover:bg-lilac-soft disabled:opacity-60 sm:px-3 sm:text-sm"
            >
              <svg viewBox="0 0 20 20" className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} aria-hidden>
                <path
                  d="M15.5 10a5.5 5.5 0 1 1-1.6-3.9L16 8V3.5l-1.5 1.5A7.5 7.5 0 1 0 17.5 10h-2z"
                  fill="currentColor"
                />
              </svg>
              <span className="hidden sm:inline">{refreshing ? "Memuat..." : "Muat ulang"}</span>
            </button>
          </div>
        </header>

        <div className="min-w-0 flex-1 space-y-6 px-4 py-5 sm:px-6 lg:px-8 lg:py-7 print:p-0">
          {pesanError && (
            <p className={pesanGalat} role="alert">
              {pesanError}
            </p>
          )}

          {data.sisaHariAkses !== null && data.sisaHariAkses <= 30 && data.aksesSampai && (
            <p className="rounded-panel bg-lemon px-4 py-3 text-sm font-semibold text-ink" role="status">
              Akses akun ini berakhir pada {tgl(data.aksesSampai)}. Simpan rapot yang dibutuhkan sebelum tanggal itu, atau{" "}
              <a href={linkWaLembaga()} target="_blank" rel="noopener noreferrer" className="text-violet underline">
                hubungi admin
              </a>
              .
            </p>
          )}

          {pengingatSpp && menuAktif !== "spp" && (
            <button
              type="button"
              onClick={() => pilihMenu("spp")}
              className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-panel px-4 py-3 text-left text-sm font-semibold ${sppTelat.length > 0 ? "bg-pink text-[#8f1a46]" : "bg-lemon text-ink"}`}
            >
              <span>{pengingatSpp}</span>
              <span className="shrink-0 underline underline-offset-2">Bayar</span>
            </button>
          )}

          {/* VIEW 1: RINGKASAN */}
          {menuAktif === "ringkasan" && (
            <>
              <section className="lapis rounded-card bg-white p-6 sm:p-8">
                <p className="text-sm font-semibold text-muted">Data siswa</p>
                <h2 className="font-display text-3xl font-semibold leading-tight text-violet sm:text-4xl">{data.namaAnak}</h2>
                <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
                  <div className="rounded-panel bg-lilac-soft px-3 py-2">
                    <dt className="text-xs font-semibold text-muted">Status</dt>
                    <dd className="font-semibold text-ink">{labelStatusAnak(data.status)}</dd>
                  </div>
                  {data.kelas && (
                    <div className="rounded-panel bg-lilac-soft px-3 py-2">
                      <dt className="text-xs font-semibold text-muted">Kelas</dt>
                      <dd className="font-semibold text-ink">
                        {data.kelas} · {data.jam}
                        <span className="block text-xs font-medium text-muted">bersama {data.pengajar}</span>
                      </dd>
                    </div>
                  )}
                  <div className="rounded-panel bg-lilac-soft px-3 py-2">
                    <dt className="text-xs font-semibold text-muted">Mulai belajar</dt>
                    <dd className="font-semibold text-ink">{tgl(data.tanggalMasuk)}</dd>
                  </div>
                </dl>
              </section>

              <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                <KartuAngka
                  label="Kehadiran"
                  nilai={data.absensi.persenHadir !== null ? `${data.absensi.persenHadir}%` : "–"}
                  ket={data.absensi.total > 0 ? `${data.absensi.hadir} hadir dari ${data.absensi.total} hari` : "Belum ada catatan absensi"}
                  onClick={() => pilihMenu("absensi")}
                />
                <KartuAngka
                  label="Rapot terbit"
                  nilai={data.rapot.length}
                  ket={rapotBaru.length > 0 ? `${rapotBaru.length} rapot baru belum dibaca` : "Lihat riwayat rapot"}
                  sorot={rapotBaru.length > 0}
                  onClick={() => pilihMenu("rapot")}
                />
                <KartuAngka
                  label="Capaian rapot terakhir"
                  nilai={terbaru ? jumlahTercapaiAkhir : "–"}
                  tambahan={terbaru ? `/${jumlahTotalAkhir}` : undefined}
                  ket={terbaru ? `Periode ${terbaru.periode}` : "Belum ada rapot terbit"}
                  onClick={() => pilihMenu("perkembangan")}
                />
                <KartuAngka
                  label="Sertifikat kelulusan"
                  nilai={data.sertifikat ? "Terbit" : "Belum"}
                  ket={data.sertifikat ? `Nomor ${data.sertifikat.nomor}` : "Terbit setelah Ananda lulus"}
                  sorot={Boolean(data.sertifikat)}
                  onClick={() => pilihMenu("sertifikat")}
                />
              </div>

              {adaSpp && (
                <section
                  className={`lapis rounded-card p-6 sm:p-7 ${
                    sppBelum.length > 0
                      ? "border-2 border-[#e55b88] bg-[#fff5f8]"
                      : sppMenunggu.length > 0
                        ? "bg-white"
                        : "bg-white"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <p
                        className={`text-xs font-semibold uppercase tracking-wide ${
                          sppBelum.length > 0 ? "text-[#b4235a]" : "text-muted"
                        }`}
                      >
                        Tagihan SPP Bulan Ini
                      </p>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          sppBelum.length > 0
                            ? "bg-[#b4235a] text-white"
                            : sppMenunggu.length > 0
                              ? "bg-lilac text-violet-dark"
                              : "bg-mint text-ok"
                        }`}
                      >
                        {sppBelum.length === 0 && sppMenunggu.length === 0 && (
                          <CentangGambar className="h-3 w-3" tebal={2.6} />
                        )}
                        {sppTelat.length > 0
                          ? "Belum Bayar · Telat"
                          : sppBelum.length > 0
                            ? "Belum Bayar"
                            : sppMenunggu.length > 0
                              ? "Sedang Dicek"
                              : "Lunas"}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => pilihMenu("spp")}
                      className={`shrink-0 cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                        sppBelum.length > 0
                          ? "bg-[#b4235a] text-white hover:bg-[#8f1a46]"
                          : "bg-lilac-soft text-violet hover:bg-lemon"
                      }`}
                    >
                      {sppBelum.length > 0 ? "Bayar Sekarang" : "Detail"}
                    </button>
                  </div>

                  <p
                    className={`mt-2.5 font-display text-3xl font-extrabold leading-none sm:text-4xl ${
                      sppBelum.length > 0 ? "text-[#b4235a]" : "text-ink"
                    }`}
                  >
                    {sppBelum.length > 0 ? formatRupiah(totalSppBelum) : "Rp 0"}
                  </p>

                  {sppBelum.length > 0 ? (
                    <p className="mt-2 text-sm font-medium text-[#8f1a46]">
                      {rentangBulan(sppBelum.map((t) => t.bulan).reverse())} ·{" "}
                      {sppBelum.length === 1
                        ? `Jatuh tempo ${tglSpp(sppBelum[0].jatuhTempo)}${sppBelum[0].telat ? ` (lewat ${-sppBelum[0].sisaHari} hari)` : sppBelum[0].sisaHari === 0 ? " (hari ini)" : ` (${sppBelum[0].sisaHari} hari lagi)`}.`
                        : `${sppBelum.length} bulan belum dibayar.`}
                    </p>
                  ) : sppMenunggu.length > 0 ? (
                    <p className="mt-2 text-sm text-muted">
                      Pembayaran {rentangBulan(sppMenunggu.map((t) => t.bulan).reverse())} sudah dikirim dan sedang dicek pengelola.
                    </p>
                  ) : (
                    <p className="mt-2 text-sm text-muted">
                      {spp.items[0] ? `SPP ${namaBulan(spp.items[0].bulan)} sudah lunas.` : "Belum ada tagihan SPP aktif."}
                    </p>
                  )}
                </section>
              )}

              {data.sertifikat && (
                <KartuSertifikat namaPanggilan={data.namaPanggilan} sertifikat={data.sertifikat} onLihat={() => pilihMenu("sertifikat")} />
              )}

              {terbaru && (
                <KartuRapotTerbaru namaPanggilan={data.namaPanggilan} rapot={terbaru} />
              )}

              {!terbaru && !data.sertifikat && (
                <section className={kartu}>
                  <h2 className="font-display text-xl font-semibold text-ink">Rapot belum tersedia</h2>
                  <p className="mt-2 text-sm leading-relaxed text-muted">
                    Rapot {data.namaPanggilan} akan muncul di sini setelah guru menerbitkannya di akhir periode belajar (setiap 3 bulan).
                  </p>
                </section>
              )}
            </>
          )}

          {/* VIEW: ABSENSI ANAK */}
          {menuAktif === "absensi" && (
            <PanelAbsensiOrtu absensi={data.absensi} namaPanggilan={data.namaPanggilan} />
          )}

          {/* VIEW 2: RAPOT DIGITAL */}
          {menuAktif === "rapot" && (
            <>
              {terbaru && <KartuRapotTerbaru namaPanggilan={data.namaPanggilan} rapot={terbaru} />}

              <section className="lapis rounded-card bg-white p-6 sm:p-8">
                <h2 className="font-display text-2xl font-semibold text-ink">{data.rapot.length ? "Riwayat rapot" : "Rapot"}</h2>
                {data.rapot.length === 0 ? (
                  <p className="mt-2 text-sm leading-relaxed text-muted">
                    Belum ada rapot. Rapot {data.namaPanggilan} akan muncul di sini setelah guru menerbitkannya di akhir periode belajar
                    (setiap 3 bulan).
                  </p>
                ) : (
                  <ul className="mt-3 divide-y divide-lilac/70">
                    {data.rapot.map((r) => (
                      <li key={r.id}>
                        <Link href={`/ortu/rapot/${r.id}`} className="flex items-center justify-between gap-3 py-3 hover:text-violet">
                          <span>
                            <span className="block font-semibold text-ink">
                              {r.periode}
                              {r.baru && <span className="ml-2 rounded-full bg-pink px-2 py-0.5 text-[10px] font-semibold text-[#b4235a]">Baru</span>}
                            </span>
                            <span className="text-xs text-muted">
                              {r.ringkas.tercapai} dari {r.ringkas.total} tercapai
                              {r.diperbaruiPada && " · diperbarui"}
                            </span>
                          </span>
                          <span className="text-sm font-semibold text-violet">Lihat ›</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </>
          )}

          {/* VIEW 3: PERKEMBANGAN ANAK */}
          {menuAktif === "perkembangan" && (
            <>
              <section className="lapis rounded-card bg-white p-4 sm:p-8">
                <h2 className="font-display text-xl font-semibold text-ink sm:text-2xl">Grafik Perkembangan {data.namaPanggilan}</h2>
                {!data.terbaru ? (
                  <p className="mt-4 rounded-panel bg-lilac-soft p-4 text-sm text-muted">
                    Grafik perkembangan akan tampil setelah rapot periode pertama diterbitkan oleh guru.
                  </p>
                ) : (
                  <div className="mt-4 space-y-4">
                    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
                      <CapaianPerAspek data={data.terbaru} />
                      <DonatStatus data={data.terbaru} />
                    </div>
                    <div className="rounded-panel border border-garis p-3.5 sm:p-5">
                      <h3 className="text-sm font-semibold text-ink sm:text-[15px]">Naik-turun antarperiode</h3>
                      <p className="mt-0.5 text-xs text-muted">
                        Garis menunjukkan jumlah kemampuan yang tercapai (dari {data.terbaru.total}) di setiap rapot.
                      </p>
                      {data.grafik.length < 2 ? (
                        <p className="mt-3 rounded-panel bg-lilac-soft px-3 py-2.5 text-[13px] text-muted sm:text-sm">
                          Grafik naik-turun tampil setelah rapot periode berikutnya terbit.
                        </p>
                      ) : (
                        <div className="mt-3">
                          <GrafikProgres titik={[...data.grafik]} />
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </section>

              {data.linimasa.length > 0 && (
                <TrackKemampuan linimasa={data.linimasa} namaPanggilan={data.namaPanggilan} />
              )}
            </>
          )}

          {/* VIEW 4: SERTIFIKAT KELULUSAN */}
          {menuAktif === "sertifikat" && (
            data.sertifikat ? (
              <KartuSertifikat namaPanggilan={data.namaPanggilan} sertifikat={data.sertifikat} tampilkanPratinjau />
            ) : (
              <section className="lapis rounded-card bg-white p-6 sm:p-8">
                <h2 className="font-display text-2xl font-semibold text-ink">Belum ada sertifikat kelulusan</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  Sertifikat digital dan ringkasan belajar akan muncul di menu ini setelah {data.namaPanggilan} dinyatakan lulus oleh guru
                  dan sertifikatnya diterbitkan.
                </p>
              </section>
            )
          )}

          {/* VIEW: KONSULTASI (UC-K) */}
          {menuAktif === "konsultasi" && adaKonsultasi && (
            <KonsultasiOrtu
              data={konsultasi}
              onData={setKonsultasi}
              namaAnak={data.namaAnak}
              namaPanggilan={data.namaPanggilan}
              aktif={data.status === "aktif"}
            />
          )}

          {/* VIEW: PEMBAYARAN SPP (UC-B) */}
          {menuAktif === "spp" && adaSpp && <SppOrtu data={spp} onData={setSpp} namaAnak={data.namaAnak} />}

          {/* VIEW 5: AKUN & KATA SANDI */}
          {menuAktif === "akun" && (
            <div className="grid gap-6 lg:grid-cols-2">
              <section className={kartu}>
                <h2 className="font-display text-xl font-semibold text-ink">Informasi Akun</h2>
                <dl className="mt-4 space-y-3 text-sm">
                  <div className="rounded-panel bg-lilac-soft px-3.5 py-2.5">
                    <dt className="text-xs font-semibold text-muted">Nama Akun</dt>
                    <dd className="font-semibold text-ink">{sesi.nama}</dd>
                  </div>
                  <div className="rounded-panel bg-lilac-soft px-3.5 py-2.5">
                    <dt className="text-xs font-semibold text-muted">Username</dt>
                    <dd className="font-semibold text-ink">{sesi.username}</dd>
                  </div>
                  <div className="rounded-panel bg-lilac-soft px-3.5 py-2.5">
                    <dt className="text-xs font-semibold text-muted">Nama Ananda</dt>
                    <dd className="font-semibold text-ink">{data.namaAnak}</dd>
                  </div>
                  {data.aksesSampai && (
                    <div className="rounded-panel bg-lemon/60 px-3.5 py-2.5">
                      <dt className="text-xs font-semibold text-ink/70">Masa akses alumni hingga</dt>
                      <dd className="font-semibold text-ink">{tgl(data.aksesSampai)}</dd>
                    </div>
                  )}
                </dl>
              </section>

              <section className={kartu}>
                <h2 className="font-display text-xl font-semibold text-ink">Ganti Kata Sandi</h2>
                <p className="mt-1 mb-4 text-xs text-muted">Gunakan kata sandi baru minimal 8 karakter.</p>
                <GantiSandiForm untuk="ortu" wajib={false} />
              </section>
            </div>
          )}
        </div>
    </KerangkaSidebar>
    <ToastNotif items={toasts} onTutup={tutupToast} />
    </>
  );
}

function KartuSertifikat({
  namaPanggilan,
  sertifikat,
  tampilkanPratinjau = false,
  onLihat,
}: {
  namaPanggilan: string;
  sertifikat: NonNullable<BerandaOrtu["sertifikat"]>;
  tampilkanPratinjau?: boolean;
  onLihat?: () => void;
}) {
  const router = useRouter();
  const onTidakSah = useCallback(() => router.replace("/masuk"), [router]);
  return (
    <section className="lapis rounded-card bg-lemon p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-ink/70">Selamat!</p>
          <h2 className="font-display text-2xl font-semibold text-ink">{namaPanggilan} sudah lulus</h2>
          <p className="mt-1 text-sm text-ink">
            Lulus pada {tgl(sertifikat.tanggalLulus)} · Sertifikat nomor <b>{sertifikat.nomor}</b>.
          </p>
        </div>
        {tampilkanPratinjau ? (
          <TombolUnduhSertifikat
            dataUrl="/api/ortu/sertifikat"
            ttdUrl="/api/ortu/sertifikat/ttd"
            className="inline-flex shrink-0 cursor-pointer rounded-full bg-violet px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-dark disabled:opacity-60"
          />
        ) : (
          onLihat && (
            <button
              type="button"
              onClick={onLihat}
              className="inline-flex shrink-0 cursor-pointer rounded-full bg-violet px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-dark"
            >
              Lihat sertifikat ›
            </button>
          )
        )}
      </div>
      {tampilkanPratinjau && (
        <div className="mt-5 rounded-2xl bg-white p-3 shadow-sm sm:p-4">
          <PratinjauSertifikatLangsung
            dataUrl="/api/ortu/sertifikat"
            ttdUrl="/api/ortu/sertifikat/ttd"
            nama={namaPanggilan}
            onTidakSah={onTidakSah}
          />
        </div>
      )}
    </section>
  );
}

function KartuRapotTerbaru({
  namaPanggilan,
  rapot,
}: {
  namaPanggilan: string;
  rapot: BerandaOrtu["rapot"][number];
}) {
  const persen = rapot.ringkas.total ? Math.round((rapot.ringkas.tercapai / rapot.ringkas.total) * 100) : 0;
  return (
    <section className="lapis overflow-hidden rounded-card bg-white p-0">
      <div className="bg-gradient-to-br from-[#ede7ff] via-[#f7f4ff] to-[#fff9e6] px-6 py-5 sm:px-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wide text-violet">Rapot terbaru</p>
            <h2 className="mt-0.5 font-display text-2xl font-bold text-ink">{rapot.periode}</h2>
          </div>
          {rapot.baru && <span className="rounded-full bg-violet px-3 py-1 text-xs font-bold text-white shadow-sm">Baru</span>}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-4 rounded-2xl border border-white/90 bg-white/95 p-4 shadow-sm">
          <div className="rounded-xl bg-mint px-4 py-2.5 text-center">
            <p className="font-display text-2xl font-bold leading-none text-ok sm:text-3xl">
              {rapot.ringkas.tercapai}
              <span className="text-base text-ok/70">/{rapot.ringkas.total}</span>
            </p>
            <p className="mt-0.5 text-[11px] font-bold text-ok">tercapai ({persen}%)</p>
          </div>
          <div className="min-w-[12rem] flex-1 space-y-2">
            <p className="text-sm leading-relaxed text-ink">
              {namaPanggilan} sudah menguasai <b>{rapot.ringkas.tercapai}</b> dari {rapot.ringkas.total} kemampuan yang dinilai di periode ini.
            </p>
            <div className="h-2.5 overflow-hidden rounded-full bg-lilac-soft">
              <div className="h-full rounded-full bg-gradient-to-r from-violet to-[#22a06b]" style={{ width: `${persen}%` }} />
            </div>
          </div>
        </div>
      </div>
      <div className="p-6 sm:px-8 sm:py-5">
        {rapot.catatanGuru && (
          <blockquote className="rounded-2xl border border-lilac border-l-4 border-l-violet/60 bg-lilac-soft/65 p-4 text-sm leading-relaxed text-ink">
            <p className="whitespace-pre-line">&ldquo;{rapot.catatanGuru}&rdquo;</p>
            <footer className="mt-1.5 text-xs font-bold text-violet-dark">— {rapot.guru}</footer>
          </blockquote>
        )}
        <Link
          href={`/ortu/rapot/${rapot.id}`}
          className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-violet px-5 py-2.5 text-sm font-bold text-white shadow-[0_3px_0_0_#3b2594] transition-transform hover:-translate-y-0.5 hover:bg-violet-dark"
        >
          Lihat rapot lengkap
        </Link>
      </div>
    </section>
  );
}

type FilterTrack = "semua" | "dikuasai" | "berlatih";

function TrackKemampuan({
  linimasa,
  namaPanggilan,
}: {
  linimasa: BerandaOrtu["linimasa"];
  namaPanggilan: string;
}) {
  const [filter, setFilter] = useState<FilterTrack>("semua");
  const total = linimasa.length;
  const dikuasai = linimasa.filter((n) => Boolean(n.sejak)).length;
  const berlatih = total - dikuasai;
  const persen = total ? Math.round((dikuasai / total) * 100) : 0;

  const tersaring = useMemo(() => {
    if (filter === "dikuasai") return linimasa.filter((n) => Boolean(n.sejak));
    if (filter === "berlatih") return linimasa.filter((n) => !n.sejak);
    return linimasa;
  }, [linimasa, filter]);

  const perKelompok = useMemo(() => {
    const peta = new Map<string, BerandaOrtu["linimasa"]>();
    for (const item of tersaring) {
      const k = item.kelompok?.trim() || "Kemampuan Umum";
      const daftar = peta.get(k);
      if (daftar) daftar.push(item);
      else peta.set(k, [item]);
    }
    return [...peta.entries()].map(([nama, daftar]) => {
      const semuaDiKelompok = linimasa.filter((n) => (n.kelompok?.trim() || "Kemampuan Umum") === nama);
      const tercapaiDiKelompok = semuaDiKelompok.filter((n) => Boolean(n.sejak)).length;
      return {
        nama,
        daftar: [...daftar].sort((a, b) => Number(!a.sejak) - Number(!b.sejak)),
        tercapai: tercapaiDiKelompok,
        total: semuaDiKelompok.length,
      };
    });
  }, [tersaring, linimasa]);

  return (
    <section className="lapis rounded-card bg-white p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold text-ink">Catatan Kemampuan {namaPanggilan}</h2>
          <p className="mt-1 text-sm text-muted">
            <b>{dikuasai}</b> dari {total} kemampuan sudah dikuasai ({persen}%).
          </p>
        </div>
        <TabPil
          label="Filter status kemampuan"
          ukuran="kecil"
          nilai={filter}
          onPilih={setFilter}
          opsi={[
            { id: "semua", label: `Semua (${total})` },
            { id: "dikuasai", label: `Sudah dikuasai (${dikuasai})` },
            { id: "berlatih", label: `Masih berlatih (${berlatih})` },
          ]}
        />
      </div>

      <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-lilac-soft" aria-hidden>
        <div className="h-full rounded-full bg-ok transition-all duration-300" style={{ width: `${persen}%` }} />
      </div>

      {perKelompok.length === 0 ? (
        <p className="mt-5 rounded-panel bg-lilac-soft p-4 text-center text-sm text-muted">
          {filter === "berlatih"
            ? `Hebat! Semua kemampuan ${namaPanggilan} sudah dikuasai.`
            : "Belum ada kemampuan yang tercatat pada kategori ini."}
        </p>
      ) : (
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {perKelompok.map((g) => {
            const p = g.total ? Math.round((g.tercapai / g.total) * 100) : 0;
            return (
              <div key={g.nama} className="rounded-card border border-lilac bg-lilac-soft/35 p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-base font-semibold text-ink">{g.nama}</h3>
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-violet">
                    {g.tercapai}/{g.total}
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white" aria-hidden>
                  <div className="h-full rounded-full bg-violet transition-all duration-300" style={{ width: `${p}%` }} />
                </div>
                <ul className="mt-3 divide-y divide-lilac/60">
                  {g.daftar.map((n) => (
                    <li key={n.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                      <span className="flex min-w-0 flex-1 items-start gap-2">
                        <span
                          className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-[11px] font-semibold ${
                            n.sejak ? "bg-mint text-ok" : "bg-white text-muted"
                          }`}
                          aria-hidden
                        >
                          {n.sejak ? "✓" : "•"}
                        </span>
                        <span className={n.sejak ? "font-semibold leading-snug text-ink" : "leading-snug text-muted"}>{n.judul}</span>
                      </span>
                      <span
                        title={n.sejak ? `Tercapai sejak ${n.sejak}` : "Masih berlatih"}
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          n.sejak ? "bg-mint text-ok" : "bg-white text-muted"
                        }`}
                      >
                        {n.sejak ?? "Berlatih"}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

type FilterStatusAbsensi = "semua" | "hadir" | "tidak_hadir" | "izin";

function labelStatusAbsensi(status: "hadir" | "tidak_hadir" | "izin"): { teks: string; warna: string } {
  switch (status) {
    case "hadir":
      return { teks: "Hadir", warna: "bg-mint text-ok" };
    case "tidak_hadir":
      return { teks: "Tidak Hadir", warna: "bg-pink text-[#b4235a]" };
    case "izin":
      return { teks: "Izin", warna: "bg-lemon text-ink" };
  }
}

function PanelAbsensiOrtu({
  absensi,
  namaPanggilan,
}: {
  absensi: BerandaOrtu["absensi"];
  namaPanggilan: string;
}) {
  const hariIni = hariIniWib();
  const [rentang, setRentang] = useState<RentangRekap>("minggu");
  const [dari, setDari] = useState<string>(() => rentangBawaan("minggu", hariIniWib()).mulai);
  const [sampai, setSampai] = useState<string>(() => rentangBawaan("minggu", hariIniWib()).selesai);
  const [status, setStatus] = useState<FilterStatusAbsensi>("semua");

  function pilihRentang(r: RentangRekap) {
    if (r === "kustom") {
      setRentang("kustom");
      return;
    }
    const { mulai, selesai } = rentangBawaan(r, hariIni);
    setRentang(r);
    setDari(mulai);
    setSampai(selesai);
  }

  function ubahDari(tglBaru: string) {
    if (!tglBaru) return;
    setRentang("kustom");
    setDari(tglBaru);
    if (tglBaru > sampai) setSampai(tglBaru);
  }

  function ubahSampai(tglBaru: string) {
    if (!tglBaru) return;
    setRentang("kustom");
    setSampai(tglBaru);
    if (tglBaru < dari) setDari(tglBaru);
  }

  function ubahBulan(ym: string) {
    const b = batasBulan(ym);
    if (!b) return;
    setRentang("bulan");
    setDari(b.mulai);
    setSampai(b.selesai);
  }

  const mingguAktif = mingguKeDariTanggal(dari);
  const daftarMinggu = useMemo(() => daftarMingguBulan(dari.slice(0, 7)), [dari]);

  function ubahMinggu(ke: number) {
    const m = daftarMinggu.find((item) => item.ke === ke);
    if (!m) return;
    setRentang("minggu");
    setDari(m.mulai);
    setSampai(m.selesai);
  }

  function ubahBulanMingguan(ym: string) {
    const daftar = daftarMingguBulan(ym);
    const m = daftar[mingguAktif - 1] ?? daftar[0];
    if (!m) return;
    setRentang("minggu");
    setDari(m.mulai);
    setSampai(m.selesai);
  }

  const perPeriode = useMemo(
    () => absensi.riwayat.filter((r) => r.tanggal >= dari && r.tanggal <= sampai),
    [absensi.riwayat, dari, sampai],
  );

  const ringkas = useMemo(() => {
    let hadir = 0;
    let tidakHadir = 0;
    let izin = 0;
    for (const r of perPeriode) {
      if (r.status === "hadir") hadir += 1;
      else if (r.status === "tidak_hadir") tidakHadir += 1;
      else if (r.status === "izin") izin += 1;
    }
    const total = perPeriode.length;
    return { hadir, tidakHadir, izin, total, persen: total > 0 ? Math.round((hadir / total) * 100) : null };
  }, [perPeriode]);

  const tersaring = useMemo(
    () => (status === "semua" ? perPeriode : perPeriode.filter((r) => r.status === status)),
    [perPeriode, status],
  );

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="lapis rounded-card bg-white p-4">
          <p className="text-xs font-semibold text-muted">Kehadiran</p>
          <p className="mt-1 font-display text-2xl font-semibold text-violet">{ringkas.persen !== null ? `${ringkas.persen}%` : "–"}</p>
          <p className="mt-0.5 text-[11px] text-muted">{ringkas.total} hari tercatat</p>
        </div>
        <div className="lapis rounded-card bg-white p-4">
          <p className="text-xs font-semibold text-ok">Hadir</p>
          <p className="mt-1 font-display text-2xl font-semibold text-ok">{ringkas.hadir}</p>
        </div>
        <div className="lapis rounded-card bg-white p-4">
          <p className="text-xs font-semibold text-[#b4235a]">Tidak Hadir</p>
          <p className="mt-1 font-display text-2xl font-semibold text-[#b4235a]">{ringkas.tidakHadir}</p>
        </div>
        <div className="lapis rounded-card bg-white p-4">
          <p className="text-xs font-semibold text-ink">Izin</p>
          <p className="mt-1 font-display text-2xl font-semibold text-ink">{ringkas.izin}</p>
        </div>
      </div>

      <section className="lapis rounded-card bg-white p-6 sm:p-8">
        {/* Mobile: Rentang & Status sejajar 2 kolom, Dari & Sampai sejajar 2 kolom */}
        <div className="space-y-3 md:hidden">
          <div className="grid grid-cols-2 items-end gap-3">
            <div className="min-w-0">
              <label htmlFor="ortu-absensi-rentang-mobile" className="block text-xs font-semibold uppercase tracking-wide text-muted">
                Rentang
              </label>
              <select
                id="ortu-absensi-rentang-mobile"
                value={rentang}
                onChange={(e) => pilihRentang(e.target.value as RentangRekap)}
                className="mt-1.5 h-[42px] w-full cursor-pointer rounded-xl border border-lilac bg-lilac-soft/60 px-3 text-sm font-semibold text-ink focus:border-violet focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet/30"
              >
                {PILIHAN_RENTANG_ABSENSI.map((r) => (
                  <option key={r.nilai} value={r.nilai}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="min-w-0">
              <label htmlFor="ortu-absensi-status-mobile" className="block text-xs font-semibold uppercase tracking-wide text-muted">
                Status
              </label>
              <select
                id="ortu-absensi-status-mobile"
                value={status}
                onChange={(e) => setStatus(e.target.value as FilterStatusAbsensi)}
                className="mt-1.5 h-[42px] w-full cursor-pointer rounded-xl border border-lilac bg-lilac-soft/60 px-3 text-sm font-semibold text-ink focus:border-violet focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet/30"
              >
                <option value="semua">Semua ({ringkas.total})</option>
                <option value="hadir">Hadir ({ringkas.hadir})</option>
                <option value="tidak_hadir">Tidak Hadir ({ringkas.tidakHadir})</option>
                <option value="izin">Izin ({ringkas.izin})</option>
              </select>
            </div>
          </div>

          {rentang === "minggu" ? (
            <div className="grid grid-cols-2 items-end gap-3">
              <div className="min-w-0">
                <label htmlFor="ortu-absensi-minggu-bulan-mobile" className="block text-xs font-semibold uppercase tracking-wide text-muted">
                  Bulan
                </label>
                <input
                  id="ortu-absensi-minggu-bulan-mobile"
                  type="month"
                  value={dari.slice(0, 7)}
                  onChange={(e) => ubahBulanMingguan(e.target.value)}
                  className="mt-1.5 min-h-0! h-[42px] w-full cursor-pointer rounded-xl border border-lilac bg-lilac-soft/60 px-3 text-sm font-medium text-ink focus:border-violet focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet/30"
                />
              </div>
              <div className="min-w-0">
                <label htmlFor="ortu-absensi-minggu-mobile" className="block text-xs font-semibold uppercase tracking-wide text-muted">
                  Minggu
                </label>
                <select
                  id="ortu-absensi-minggu-mobile"
                  value={mingguAktif}
                  onChange={(e) => ubahMinggu(Number(e.target.value))}
                  className="mt-1.5 h-[42px] w-full cursor-pointer rounded-xl border border-lilac bg-lilac-soft/60 px-3 text-sm font-semibold text-ink focus:border-violet focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet/30"
                >
                  {daftarMinggu.map((m) => (
                    <option key={m.ke} value={m.ke}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ) : rentang === "bulan" ? (
            <div>
              <label htmlFor="ortu-absensi-bulan-mobile" className="block text-xs font-semibold uppercase tracking-wide text-muted">
                Pilih Bulan
              </label>
              <input
                id="ortu-absensi-bulan-mobile"
                type="month"
                value={dari.slice(0, 7)}
                onChange={(e) => ubahBulan(e.target.value)}
                className="mt-1.5 min-h-0! h-[42px] w-full cursor-pointer rounded-xl border border-lilac bg-lilac-soft/60 px-3 text-sm font-medium text-ink focus:border-violet focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet/30"
              />
            </div>
          ) : (
            <div className="grid grid-cols-2 items-end gap-3">
              <div className="min-w-0">
                <label htmlFor="ortu-absensi-dari-mobile" className="block text-xs font-semibold uppercase tracking-wide text-muted">
                  Dari Tanggal
                </label>
                <input
                  id="ortu-absensi-dari-mobile"
                  type="date"
                  value={dari}
                  onChange={(e) => ubahDari(e.target.value)}
                  className="mt-1.5 min-h-0! h-[42px] w-full rounded-xl border border-lilac bg-lilac-soft/60 px-3 text-sm font-medium text-ink focus:border-violet focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet/30"
                />
              </div>
              <div className="min-w-0">
                <label htmlFor="ortu-absensi-sampai-mobile" className="block text-xs font-semibold uppercase tracking-wide text-muted">
                  Sampai Tanggal
                </label>
                <input
                  id="ortu-absensi-sampai-mobile"
                  type="date"
                  value={sampai}
                  min={dari}
                  onChange={(e) => ubahSampai(e.target.value)}
                  className="mt-1.5 min-h-0! h-[42px] w-full rounded-xl border border-lilac bg-lilac-soft/60 px-3 text-sm font-medium text-ink focus:border-violet focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet/30"
                />
              </div>
            </div>
          )}
        </div>

        {/* Desktop: Status (dropdown), Mingguan/Bulanan/Kustom, dan Bulan / Dari–s.d. samping-sampingan satu baris */}
        <div className="hidden md:flex md:flex-wrap md:items-center md:justify-between md:gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex shrink-0 items-center gap-2">
              <label htmlFor="ortu-absensi-status-desktop" className="text-xs font-semibold text-muted">
                Status
              </label>
              <select
                id="ortu-absensi-status-desktop"
                value={status}
                onChange={(e) => setStatus(e.target.value as FilterStatusAbsensi)}
                className="h-[38px] cursor-pointer rounded-full border border-lilac bg-lilac-soft/60 px-3.5 text-xs font-semibold text-ink focus:border-violet focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet/30"
              >
                <option value="semua">Semua ({ringkas.total})</option>
                <option value="hadir">Hadir ({ringkas.hadir})</option>
                <option value="tidak_hadir">Tidak Hadir ({ringkas.tidakHadir})</option>
                <option value="izin">Izin ({ringkas.izin})</option>
              </select>
            </div>

            <TabPil
              label="Rentang waktu absensi"
              ukuran="kecil"
              nilai={rentang}
              onPilih={pilihRentang}
              opsi={PILIHAN_RENTANG_ABSENSI.map((r) => ({ id: r.nilai, label: r.label }))}
            />
          </div>

          {rentang === "minggu" ? (
            <div className="flex shrink-0 items-center gap-2">
              <label htmlFor="ortu-absensi-minggu-bulan-desktop" className="shrink-0 text-xs font-semibold text-muted">
                Bulan
              </label>
              <input
                id="ortu-absensi-minggu-bulan-desktop"
                type="month"
                value={dari.slice(0, 7)}
                onChange={(e) => ubahBulanMingguan(e.target.value)}
                className="min-h-0! h-[38px] w-auto! cursor-pointer rounded-full border border-lilac bg-lilac-soft/60 px-3.5 text-xs font-semibold text-ink focus:border-violet focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet/30"
              />
              <label htmlFor="ortu-absensi-minggu-desktop" className="shrink-0 text-xs font-semibold text-muted">
                Minggu
              </label>
              <select
                id="ortu-absensi-minggu-desktop"
                value={mingguAktif}
                onChange={(e) => ubahMinggu(Number(e.target.value))}
                className="h-[38px] cursor-pointer rounded-full border border-lilac bg-lilac-soft/60 px-3.5 text-xs font-semibold text-ink focus:border-violet focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet/30"
              >
                {daftarMinggu.map((m) => (
                  <option key={m.ke} value={m.ke}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          ) : rentang === "bulan" ? (
            <div className="flex shrink-0 items-center gap-2">
              <label htmlFor="ortu-absensi-bulan-desktop" className="shrink-0 text-xs font-semibold text-muted">
                Bulan
              </label>
              <input
                id="ortu-absensi-bulan-desktop"
                type="month"
                value={dari.slice(0, 7)}
                onChange={(e) => ubahBulan(e.target.value)}
                className="min-h-0! h-[38px] w-auto! cursor-pointer rounded-full border border-lilac bg-lilac-soft/60 px-3.5 text-xs font-semibold text-ink focus:border-violet focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet/30"
              />
            </div>
          ) : (
            <div className="flex shrink-0 items-center gap-2">
              <label htmlFor="ortu-absensi-dari-desktop" className="shrink-0 text-xs font-semibold text-muted">
                Dari
              </label>
              <input
                id="ortu-absensi-dari-desktop"
                type="date"
                value={dari}
                onChange={(e) => ubahDari(e.target.value)}
                className="min-h-0! h-[38px] w-auto! rounded-full border border-lilac bg-lilac-soft/60 px-3.5 text-xs font-semibold text-ink focus:border-violet focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet/30"
              />
              <label htmlFor="ortu-absensi-sampai-desktop" className="shrink-0 text-xs font-semibold text-muted">
                s.d.
              </label>
              <input
                id="ortu-absensi-sampai-desktop"
                type="date"
                value={sampai}
                min={dari}
                onChange={(e) => ubahSampai(e.target.value)}
                className="min-h-0! h-[38px] w-auto! rounded-full border border-lilac bg-lilac-soft/60 px-3.5 text-xs font-semibold text-ink focus:border-violet focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet/30"
              />
            </div>
          )}
        </div>

        {tersaring.length === 0 ? (
          <p className="mt-5 rounded-panel bg-lilac-soft p-5 text-center text-sm text-muted">
            {absensi.total === 0
              ? `Belum ada catatan absensi untuk ${namaPanggilan}.`
              : "Tidak ada catatan kehadiran pada filter yang dipilih."}
          </p>
        ) : (
          <ul className="mt-5 divide-y divide-lilac/70 rounded-card border border-lilac bg-lilac-soft/20">
            {tersaring.map((r) => {
              const info = labelStatusAbsensi(r.status);
              return (
                <li key={r.tanggal} className="flex items-start justify-between gap-3 px-4 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-semibold text-ink">{formatHariTanggal(r.tanggal)}</p>
                    {r.status === "izin" && r.catatan && (
                      <p className="mt-0.5 text-xs text-muted">Catatan izin: {r.catatan}</p>
                    )}
                  </div>
                  <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${info.warna}`}>{info.teks}</span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
