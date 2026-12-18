"use client";

import TabPil from "@/components/TabPil";
import TombolIkon, { IkonBuka, IkonWa } from "@/components/TombolIkon";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Logo, tombolSekunder } from "@/components/BrandMark";
import MenuAsal from "@/components/MenuAsal";
import { AkordeonSidebar, KerangkaSidebar, TombolSidebarDesktop } from "@/components/KerangkaSidebarDesktop";
import ToastNotif, { useToastAntrean } from "@/components/ToastNotif";
import BeritaEditor from "@/components/BeritaEditor";
import JadwalEditor from "@/components/JadwalEditor";
import KontenEditor from "@/components/KontenEditor";
import GuruEditor from "@/components/GuruEditor";
import type { Konten } from "@/lib/konten";
import AbsensiEditor from "@/components/AbsensiEditor";
import AkunEditor from "@/components/AkunEditor";
import KelasEditor from "@/components/KelasEditor";
import KotakAkunOrtu, { type InfoAkunOrtu } from "@/components/KotakAkunOrtu";
import IndikatorPeriodeEditor from "@/components/IndikatorPeriodeEditor";
import KonsultasiEditor from "@/components/KonsultasiEditor";
import SppEditor from "@/components/SppEditor";
import KelulusanEditor from "@/components/KelulusanEditor";
import LogView from "@/components/LogView";
import PenilaianEditor from "@/components/PenilaianEditor";
import ProfilEditor from "@/components/ProfilEditor";
import RingkasanRapotPanel, { KartuAngka } from "@/components/RingkasanRapot";
import type { RingkasanRapot } from "@/lib/ringkasanStore";
import SiswaEditor from "@/components/SiswaEditor";
import type { HasilAkunOrtu } from "@/lib/akunStore";
import TestimoniEditor from "@/components/TestimoniEditor";
import { linkWa, pesanPendaftar, pesanTawaranKursi } from "@/lib/pesanWa";
import PendaftarManualForm from "@/components/PendaftarManualForm";
import QrPendaftaran from "@/components/QrPendaftaran";
import { scrollKeAtasInstan } from "@/components/SmoothScroll";
import { labelPeran } from "@/components/gayaAdmin";
import { formatTanggalIndo, formatWaktuIndo, hitungUsiaRingkas, keNomorWa } from "@/lib/formatPendaftar";
import type { NotifikasiAdmin } from "@/lib/notifStore";
import type { Pendaftar } from "@/lib/pendaftarStore";
import { bangunJadwal, cariSesiDiJadwal, type JadwalConfig } from "@/lib/slotHelper";
import {
  labelHubungan,
  labelStatus,
  STATUS_PENDAFTAR,
  statusAktif,
  type StatusPendaftar,
  warnaStatus,
} from "@/lib/statusPendaftar";

type MenuAdmin =
  | "ringkasan"
  | "pendaftaran"
  | "jadwal"
  | "kelas"
  | "siswa"
  | "absensi"
  | "konten"
  | "guru"
  | "berita"
  | "testimoni"
  | "qr"
  | "profil"
  | "akun"
  | "log"
  | "penilaian"
  | "konsultasi"
  | "indikator"
  | "kelulusan"
  | "spp";

// Menu yang boleh dibuka guru (UC-A07). Menu lain disembunyikan dan juga ditolak di server (403).
const MENU_GURU: MenuAdmin[] = ["ringkasan", "pendaftaran", "kelas", "siswa", "absensi", "kelulusan", "penilaian", "konsultasi", "profil"];

export type SesiDashboard = { akunId: string; nama: string; username: string; peran: "admin" | "guru"; namaPengajar: string | null };
type TabPendaftaran = "semua" | StatusPendaftar;

const avatarWarna = ["bg-pink text-violet", "bg-mint text-ok", "bg-lemon text-ink", "bg-lilac text-violet"];

function inisialNama(nama: string): string {
  const bagian = nama.trim().split(/\s+/);
  if (!bagian[0]) return "?";
  if (bagian.length === 1) return bagian[0].slice(0, 1).toUpperCase();
  return `${bagian[0][0]}${bagian[1][0]}`.toUpperCase();
}

function urlWa(p: Pendaftar, antrean?: { nomor: number; total: number }): string {
  return linkWa(keNomorWa(p.noHp), pesanPendaftar(p, antrean));
}

function urlTawaran(p: Pendaftar): string {
  return linkWa(keNomorWa(p.noHp), pesanTawaranKursi(p));
}

function labelWa(status: StatusPendaftar): string {
  switch (status) {
    case "menunggu":
      return "Jadwalkan test class via WhatsApp";
    case "mulai_belajar":
      return "Sambut via WhatsApp";
    default:
      return "Kabari via WhatsApp";
  }
}

function Lencana({ status, className = "" }: { status: StatusPendaftar; className?: string }) {
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${warnaStatus[status]} ${className}`}>
      {labelStatus[status]}
    </span>
  );
}

export default function AdminDashboard({
  initialItems,
  initialNotifs,
  initialConfig,
  initialKonten,
  sesi,
}: {
  initialItems: Pendaftar[];
  initialNotifs: NotifikasiAdmin[];
  initialConfig: JadwalConfig;
  initialKonten: Konten;
  sesi: SesiDashboard;
}) {
  const router = useRouter();
  const admin = sesi.peran === "admin";
  const [kotakAkun, setKotakAkun] = useState<InfoAkunOrtu | null>(null);
  const tampilkanAkunOrtu = (p: Pendaftar, a: HasilAkunOrtu | null | undefined) => {
    if (!a) return;
    setKotakAkun({
      namaAnak: p.namaAnak,
      namaOrtu: p.namaOrtu,
      hubungan: p.hubungan,
      noHp: p.noHp,
      username: a.username,
      sandiSementara: a.status === "dibuat" ? a.sandiSementara : undefined,
      status: a.status,
      perluCekUsername: a.status === "dibuat" ? a.perluCekUsername : false,
    });
  };
  const [items, setItems] = useState<Pendaftar[]>(initialItems);
  const [ringkasanR, setRingkasanR] = useState<RingkasanRapot | null>(null);
  const [konsultasiMenunggu, setKonsultasiMenunggu] = useState(0);
  const [sppMenunggu, setSppMenunggu] = useState(0);
  const [notifs, setNotifs] = useState<NotifikasiAdmin[]>(initialNotifs);
  const [config, setConfig] = useState<JadwalConfig>(initialConfig);
  const [konten, setKonten] = useState<Konten>(initialKonten);

  const [menuAktif, setMenuAktif] = useState<MenuAdmin>("ringkasan");
  // Pengajar yang dibuka saat berpindah antara Jadwal & Slot dan Isi Kelas (key dipakai untuk memuat ulang tab-nya).
  const [fokusPengajar, setFokusPengajar] = useState<{ nama: string; n: number } | null>(null);
  const lompat = (menu: MenuAdmin, nama: string) => {
    setFokusPengajar((f) => ({ nama, n: (f?.n ?? 0) + 1 }));
    setMenuAktif(menu);
    scrollKeAtasInstan();
  };
  // Anak yang dibuka di Data Siswa saat datang dari Isi Kelas ("baru" = form tambah anak).
  const [fokusSiswa, setFokusSiswa] = useState<{ id: string; n: number } | null>(null);
  const bukaDataSiswa = (id: string | null) => {
    setFokusSiswa((f) => ({ id: id ?? "baru", n: (f?.n ?? 0) + 1 }));
    setMenuAktif("siswa");
    scrollKeAtasInstan();
  };
  const [tabPendaftaran, setTabPendaftaran] = useState<TabPendaftaran>("semua");
  const [filterSesi, setFilterSesi] = useState("");
  const [filterSumber, setFilterSumber] = useState<"" | "form" | "manual">("");
  const [formManualTerbuka, setFormManualTerbuka] = useState(false);
  const [sidebarDesktop, setSidebarDesktop] = useState(true);
  const [sidebarMobile, setSidebarMobile] = useState(false);
  // Grup menu yang dibuka/dilipat; tersimpan di browser. Grup tanpa pilihan tersimpan terbuka bila berisi menu aktif.
  const [grupTerbuka, setGrupTerbuka] = useState<Record<string, boolean>>({});
  useEffect(() => {
    try {
      const simpan = JSON.parse(localStorage.getItem("lb-admin-grup") ?? "{}") as Record<string, boolean>;
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (simpan && typeof simpan === "object") setGrupTerbuka(simpan);
    } catch {
      /* abaikan data rusak */
    }
  }, []);
  useEffect(() => {
    if (Object.keys(grupTerbuka).length > 0) localStorage.setItem("lb-admin-grup", JSON.stringify(grupTerbuka));
  }, [grupTerbuka]);
  const [notifDropdown, setNotifDropdown] = useState(false);
  const notifBtnRef = useRef<HTMLButtonElement>(null);
  const { toasts, tambahToast, tutupToast } = useToastAntrean();
  const seenNotifIdsRef = useRef<Set<string>>(new Set(initialNotifs.map((n) => n.id)));
  const sedangSyncRef = useRef(false);
  const prevKonsultasiRef = useRef<number | null>(null);
  const prevSppRef = useRef<number | null>(null);

  const [cari, setCari] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  // Konfirmasi dua langkah untuk status yang berdampak besar (Mulai belajar, Ditolak, Dibatalkan, atau keluar dari Mulai belajar).
  const [konfirmStatus, setKonfirmStatus] = useState<{ id: string; status: StatusPendaftar; yakin: boolean } | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [pesanError, setPesanError] = useState("");
  const [catatanDraft, setCatatanDraft] = useState<{ id: string | null; teks: string }>({ id: null, teks: "" });

  const { jadwal: jadwalLive, ringkasSlot: ringkas } = useMemo(() => bangunJadwal(config), [config]);

  // Pendaftar yang perlu ditindaklanjuti admin: baru masuk atau di daftar tunggu.
  const menungguItems = useMemo(
    () => items.filter((p) => p.status === "menunggu" || p.status === "daftar_tunggu"),
    [items],
  );
  const mulaiBelajarItems = useMemo(
    () => items.filter((p) => p.status === "mulai_belajar"),
    [items],
  );
  const hitungStatus = useMemo(() => {
    const h = Object.fromEntries(STATUS_PENDAFTAR.map((s) => [s, 0])) as Record<StatusPendaftar, number>;
    for (const p of items) h[p.status] += 1;
    return h;
  }, [items]);
  const aktifPerSesi = useMemo(() => {
    const m: Record<string, number> = {};
    for (const p of items) if (statusAktif(p.status)) m[p.sesiId] = (m[p.sesiId] ?? 0) + 1;
    return m;
  }, [items]);
  // Urutan antrean di daftar tunggu per sesi: siapa yang mendaftar lebih dulu mendapat nomor lebih kecil.
  const antreanPerId = useMemo(() => {
    const m: Record<string, { nomor: number; total: number }> = {};
    const perSesi: Record<string, Pendaftar[]> = {};
    for (const p of items) if (p.status === "daftar_tunggu") (perSesi[p.sesiId] ??= []).push(p);
    for (const daftar of Object.values(perSesi)) {
      daftar.sort((a, b) => a.dibuatPada.localeCompare(b.dibuatPada));
      daftar.forEach((p, i) => {
        m[p.id] = { nomor: i + 1, total: daftar.length };
      });
    }
    return m;
  }, [items]);
  const waUrl = (p: Pendaftar) => urlWa(p, antreanPerId[p.id]);

  // Sesi yang punya orang menunggu, diurutkan dari yang kursinya paling longgar. "Kursi longgar" = kosong di Isi Kelas atau
  // di angka slot website; admin yang memutuskan kapan kursi benar-benar ditawarkan.
  const tawaranKursi = useMemo(() => {
    const hasil: {
      id: string;
      label: string;
      kursi: number;
      longgarKelas: number | null;
      kosongWebsite: number;
      tunggu: Pendaftar[];
      calon: Pendaftar;
    }[] = [];
    for (const d of jadwalLive) {
      for (const s of d.sesi) {
        const tunggu = items
          .filter((p) => p.status === "daftar_tunggu" && p.sesiId === s.id)
          .sort((a, b) => a.dibuatPada.localeCompare(b.dibuatPada));
        if (tunggu.length === 0) continue;
        const anak = config.anakPerSesi?.[s.id];
        const longgarKelas = anak === undefined ? null : Math.max(0, s.kapasitas - anak);
        hasil.push({
          id: s.id,
          label: `${d.pengajar} · ${s.kelas} (${s.mulai}–${s.selesai})`,
          kursi: Math.max(s.kosong, longgarKelas ?? 0),
          longgarKelas,
          kosongWebsite: s.kosong,
          tunggu,
          calon: tunggu.find((p) => !p.ditawariPada) ?? tunggu[0],
        });
      }
    }
    return hasil.sort((a, b) => b.kursi - a.kursi);
  }, [items, jadwalLive, config.anakPerSesi]);

  // Tawarkan kursi: buka WhatsApp dulu (agar tidak diblokir browser), lalu catat bahwa kursi sudah ditawarkan.
  function tawarkanKursi(p: Pendaftar) {
    window.open(urlTawaran(p), "_blank", "noopener,noreferrer");
    void updatePendaftarApi(p.id, { tawarkan: true });
  }

  const tungguPerSesi = useMemo(() => {
    const m: Record<string, number> = {};
    for (const p of items) if (p.status === "daftar_tunggu") m[p.sesiId] = (m[p.sesiId] ?? 0) + 1;
    return m;
  }, [items]);
  const notifTampil = useMemo(
    () => (admin ? notifs : notifs.filter((n) => n.jenis !== "spp_bukti")),
    [admin, notifs],
  );
  const unreadCount = useMemo(() => notifTampil.filter((n) => !n.dibaca).length, [notifTampil]);

  const filteredItems = useMemo(() => {
    const q = cari.trim().toLowerCase();
    return items.filter((p) => {
      if (tabPendaftaran !== "semua" && p.status !== tabPendaftaran) return false;
      if (filterSesi && p.sesiId !== filterSesi) return false;
      if (filterSumber && p.sumber !== filterSumber) return false;
      if (!q) return true;
      return (
        p.namaAnak.toLowerCase().includes(q) ||
        p.namaOrtu.toLowerCase().includes(q) ||
        p.noHp.toLowerCase().includes(q) ||
        p.kode.toLowerCase().includes(q) ||
        p.alamat.toLowerCase().includes(q) ||
        (p.sesiLabel ?? "").toLowerCase().includes(q)
      );
    });
  }, [items, tabPendaftaran, filterSesi, filterSumber, cari]);

  const selectedItem = useMemo(() => items.find((p) => p.id === selectedId) ?? null, [items, selectedId]);

  // Isi kotak catatan: draf yang sedang diketik, atau catatan tersimpan untuk pendaftar yang dipilih.
  const catatan = catatanDraft.id === selectedId ? catatanDraft.teks : (selectedItem?.catatanAdmin ?? "");
  const setCatatan = (teks: string) => setCatatanDraft({ id: selectedId, teks });
  const [pesanDraft, setPesanDraft] = useState<{ id: string | null; teks: string }>({ id: null, teks: "" });
  const pesanOrtu = pesanDraft.id === selectedId ? pesanDraft.teks : (selectedItem?.pesanOrtu ?? "");
  const setPesanOrtu = (teks: string) => setPesanDraft({ id: selectedId, teks });

  const urlCsv = useMemo(() => {
    const q = new URLSearchParams();
    if (tabPendaftaran !== "semua") q.set("status", tabPendaftaran);
    if (filterSesi) q.set("sesi", filterSesi);
    const s = q.toString();
    return `/api/admin/pendaftar/export${s ? `?${s}` : ""}`;
  }, [tabPendaftaran, filterSesi]);

  const syncData = useCallback(
    async (silent = false) => {
      if (silent && sedangSyncRef.current) return;
      sedangSyncRef.current = true;
      if (!silent) {
        setRefreshing(true);
        setPesanError("");
      }
      try {
        const [resP, resN, resS, resR] = await Promise.all([
          fetch("/api/pendaftar", { cache: "no-store" }),
          fetch("/api/admin/notifikasi", { cache: "no-store" }),
          fetch("/api/admin/slots", { cache: "no-store" }),
          fetch("/api/admin/ringkasan", { cache: "no-store" }),
        ]);
        if (resP.status === 401 || resN.status === 401 || resS.status === 401) {
          router.refresh();
          return;
        }
        if (resP.ok) setItems(((await resP.json()) as { items: Pendaftar[] }).items);

        let adaNotifKonsultasiBaru = false;
        let adaNotifSppBaru = false;
        if (resN.ok) {
          const daftarNotif = ((await resN.json()) as { items: NotifikasiAdmin[] }).items;
          const seen = seenNotifIdsRef.current;
          const baruMasuk = daftarNotif.filter((n) => !seen.has(n.id));
          for (const n of daftarNotif) seen.add(n.id);

          for (const n of [...baruMasuk].reverse()) {
            if (n.dibaca) continue;
            if (n.jenis === "spp_bukti" && !admin) continue;
            if (n.jenis === "pendaftar_baru" || n.jenis === "daftar_tunggu") {
              tambahToast({
                badge: n.jenis === "pendaftar_baru" ? "Pendaftar Baru" : "Daftar Tunggu",
                nada: n.jenis === "pendaftar_baru" ? "peringatan" : "info",
                judul: n.judul,
                pesan: n.pesan,
                aksiLabel: "Lihat",
                onAksi: () => {
                  void tandaiNotifDibaca(n.id);
                  setMenuAktif("pendaftaran");
                  setTabPendaftaran("semua");
                  setFilterSesi("");
                  if (n.pendaftarId) setSelectedId(n.pendaftarId);
                  scrollKeAtasInstan();
                },
              });
            } else if (n.jenis === "konsultasi_baru") {
              adaNotifKonsultasiBaru = true;
              tambahToast({
                badge: "Konsultasi",
                nada: "info",
                judul: n.judul,
                pesan: n.pesan,
                aksiLabel: "Buka",
                onAksi: () => {
                  void tandaiNotifDibaca(n.id);
                  setMenuAktif("konsultasi");
                  scrollKeAtasInstan();
                },
              });
            } else if (n.jenis === "spp_bukti" && admin) {
              adaNotifSppBaru = true;
              tambahToast({
                badge: "Bukti SPP",
                nada: "sukses",
                judul: n.judul,
                pesan: n.pesan,
                aksiLabel: "Cek SPP",
                onAksi: () => {
                  void tandaiNotifDibaca(n.id);
                  setMenuAktif("spp");
                  scrollKeAtasInstan();
                },
              });
            }
          }
          setNotifs(daftarNotif);
        }

        if (resS.ok) setConfig(((await resS.json()) as { config: JadwalConfig }).config);
        if (resR.ok) {
          const d = (await resR.json()) as { ringkasan: RingkasanRapot; konsultasiMenunggu: number; sppMenunggu: number };
          if (
            prevKonsultasiRef.current !== null &&
            d.konsultasiMenunggu > prevKonsultasiRef.current &&
            !adaNotifKonsultasiBaru
          ) {
            tambahToast({
              badge: "Konsultasi",
              nada: "info",
              judul: "Pengajuan konsultasi baru",
              pesan: `Ada ${d.konsultasiMenunggu} pengajuan konsultasi orang tua yang menunggu jawaban.`,
              aksiLabel: "Buka",
              onAksi: () => {
                setMenuAktif("konsultasi");
                scrollKeAtasInstan();
              },
            });
          }
          if (admin && prevSppRef.current !== null && d.sppMenunggu > prevSppRef.current && !adaNotifSppBaru) {
            tambahToast({
              badge: "Bukti SPP",
              nada: "sukses",
              judul: "Bukti pembayaran SPP baru",
              pesan: `Ada ${d.sppMenunggu} bukti pembayaran SPP yang menunggu dicek.`,
              aksiLabel: "Cek SPP",
              onAksi: () => {
                setMenuAktif("spp");
                scrollKeAtasInstan();
              },
            });
          }
          prevKonsultasiRef.current = d.konsultasiMenunggu;
          prevSppRef.current = d.sppMenunggu;
          setRingkasanR(d.ringkasan);
          setKonsultasiMenunggu(d.konsultasiMenunggu);
          setSppMenunggu(d.sppMenunggu);
        }
      } catch {
        if (!silent) setPesanError("Gagal memuat ulang data dari server.");
      } finally {
        sedangSyncRef.current = false;
        if (!silent) setRefreshing(false);
      }
    },
    [admin, router, tambahToast],
  );

  // Angka ringkasan rapot dimuat saat dasbor dibuka (sisanya ikut sinkron berkala).
  useEffect(() => {
    let batal = false;
    fetch("/api/admin/ringkasan", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { ringkasan: RingkasanRapot; konsultasiMenunggu: number; sppMenunggu: number } | null) => {
        if (batal || !d) return;
        prevKonsultasiRef.current = d.konsultasiMenunggu;
        prevSppRef.current = d.sppMenunggu;
        setRingkasanR(d.ringkasan);
        setKonsultasiMenunggu(d.konsultasiMenunggu);
        setSppMenunggu(d.sppMenunggu);
      })
      .catch(() => {});
    return () => {
      batal = true;
    };
  }, []);

  useEffect(() => {
    const saatFokus = () => {
      if (document.visibilityState === "visible") void syncData(true);
    };
    const timer = setInterval(saatFokus, 4000);
    window.addEventListener("focus", saatFokus);
    document.addEventListener("visibilitychange", saatFokus);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", saatFokus);
      document.removeEventListener("visibilitychange", saatFokus);
    };
  }, [syncData]);

  async function tandaiNotifDibaca(id?: string) {
    try {
      const res = await fetch("/api/admin/notifikasi", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(id ? { id } : {}),
      });
      if (res.ok) setNotifs(((await res.json()) as { items: NotifikasiAdmin[] }).items);
    } catch {
      // Abaikan
    }
  }

  function bukaDariNotif(notif: NotifikasiAdmin) {
    void tandaiNotifDibaca(notif.id);
    setNotifDropdown(false);
    if (notif.jenis === "konsultasi_baru") {
      setMenuAktif("konsultasi");
      scrollKeAtasInstan();
      return;
    }
    if (notif.jenis === "spp_bukti" && admin) {
      setMenuAktif("spp");
      scrollKeAtasInstan();
      return;
    }
    if (notif.pendaftarId && items.some((it) => it.id === notif.pendaftarId)) {
      setMenuAktif("pendaftaran");
      setTabPendaftaran("semua");
      setFilterSesi("");
      setSelectedId(notif.pendaftarId);
      scrollKeAtasInstan();
    }
  }

  async function updatePendaftarApi(
    id: string,
    patch: { status?: StatusPendaftar; sesiId?: string; catatanAdmin?: string; pesanOrtu?: string; tawarkan?: boolean },
  ): Promise<Pendaftar | null> {
    setBusyId(id);
    setPesanError("");
    try {
      const res = await fetch(`/api/pendaftar/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (res.status === 401) {
        router.refresh();
        return null;
      }
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        item?: Pendaftar;
        akunOrtu?: HasilAkunOrtu | null;
        akunGagal?: boolean;
      };
      if (!res.ok || !data.item) {
        setPesanError(data.error || "Gagal memperbarui data pendaftar.");
        return null;
      }
      setItems((prev) => prev.map((it) => (it.id === id ? data.item! : it)));
      tampilkanAkunOrtu(data.item, data.akunOrtu);
      if (data.akunGagal) setPesanError("Status tersimpan, tapi akun orang tua gagal dibuat. Buat dari menu Data Siswa.");
      void syncData(true);
      return data.item;
    } catch {
      setPesanError("Gagal terhubung ke server. Coba lagi.");
      return null;
    } finally {
      setBusyId(null);
    }
  }

  async function hapusItem(id: string) {
    setBusyId(id);
    setPesanError("");
    try {
      const res = await fetch(`/api/pendaftar/${encodeURIComponent(id)}`, { method: "DELETE" });
      if (res.status === 401) {
        router.refresh();
        return;
      }
      if (!res.ok) throw new Error("Gagal menghapus data.");
      setItems((prev) => prev.filter((it) => it.id !== id));
      if (selectedId === id) setSelectedId(null);
      setConfirmDeleteId(null);
      void syncData(true);
    } catch {
      setPesanError("Gagal menghapus data pendaftar.");
    } finally {
      setBusyId(null);
    }
  }

  async function logout() {
    await fetch("/api/admin/login", { method: "DELETE" });
    router.refresh();
  }

  const navMenu: {
    id: MenuAdmin;
    label: string;
    jumlah?: number;
    badgeTone?: string;
    ikon: React.ReactNode;
  }[] = [
    {
      id: "ringkasan",
      label: "Ringkasan",
      ikon: (
        <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden>
          <rect x="3" y="3" width="6" height="6" rx="1.8" fill="currentColor" />
          <rect x="11" y="3" width="6" height="6" rx="1.8" fill="currentColor" opacity="0.55" />
          <rect x="3" y="11" width="6" height="6" rx="1.8" fill="currentColor" opacity="0.55" />
          <rect x="11" y="11" width="6" height="6" rx="1.8" fill="currentColor" />
        </svg>
      ),
    },
    {
      id: "pendaftaran",
      label: "Pendaftaran",
      jumlah: menungguItems.length > 0 ? menungguItems.length : items.length,
      badgeTone: menungguItems.length > 0 ? "bg-lemon text-ink" : "bg-lilac text-ink",
      ikon: (
        <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden>
          <circle cx="8" cy="7" r="3" fill="currentColor" />
          <path d="M3 16c.7-2.6 2.6-3.8 5-3.8s4.3 1.2 5 3.8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <circle cx="14.5" cy="8" r="2" fill="currentColor" opacity="0.65" />
          <path d="M14 12.6c1.6.3 2.7 1.3 3.2 3.1" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      ),
    },
    {
      id: "jadwal",
      label: "Jadwal & Slot",
      jumlah: ringkas.kosong,
      badgeTone: "bg-mint text-ok",
      ikon: (
        <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden>
          <rect x="3" y="4.5" width="14" height="12.5" rx="3" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="M7 2.5v3M13 2.5v3M3 8.5h14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      ),
    },
    {
      id: "kelas",
      label: "Isi Kelas",
      ikon: (
        <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden>
          <circle cx="7" cy="7" r="2.6" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="14" cy="8" r="2.1" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <path d="M2.5 16c.3-2.8 2.3-4.2 4.5-4.2s4.2 1.4 4.5 4.2M12.5 12.3c2.2-.3 4.4.8 5 3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      ),
    },
    {
      id: "siswa",
      label: "Data Siswa",
      ikon: (
        <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden>
          <rect x="3" y="3" width="14" height="14" rx="3" fill="none" stroke="currentColor" strokeWidth="1.9" />
          <circle cx="8" cy="8.5" r="2" fill="currentColor" />
          <path d="M5.5 14c.4-1.6 1.4-2.4 2.5-2.4s2.1.8 2.5 2.4M12 8h3M12 11h3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      ),
    },
    {
      id: "absensi",
      label: "Absensi",
      ikon: (
        <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden>
          <rect x="3.5" y="3" width="13" height="14.5" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <path d="M7 2.5v2M13 2.5v2M6.8 9.2l1.6 1.6 4.8-4.2M6.8 14h6.4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
    },
    {
      id: "konten",
      label: "Konten Website",
      ikon: (
        <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden>
          <rect x="3" y="3.5" width="14" height="13" rx="3" fill="none" stroke="currentColor" strokeWidth="2" />
          <circle cx="7.5" cy="8" r="1.5" fill="currentColor" />
          <path d="M4 14.5l4-3.5 3 2.5 2.5-2 3 3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      ),
    },
    {
      id: "guru",
      label: "Profil Guru",
      jumlah: konten.guru.length,
      badgeTone: "bg-pink text-ink",
      ikon: (
        <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden>
          <circle cx="10" cy="6.8" r="3.2" fill="none" stroke="currentColor" strokeWidth="1.9" />
          <path d="M4 17c.8-3 3.2-4.5 6-4.5s5.2 1.5 6 4.5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
        </svg>
      ),
    },
    {
      id: "berita",
      label: "Berita & Update",
      jumlah: konten.berita.length,
      badgeTone: "bg-lilac text-violet",
      ikon: (
        <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden>
          <rect x="3" y="4" width="14" height="12" rx="2.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <path d="M6.5 8h4M6.5 11h7M6.5 13.8h5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      ),
    },
    {
      id: "testimoni",
      label: "Testimoni",
      jumlah: konten.testimoni.length || undefined,
      badgeTone: "bg-lilac text-ink",
      ikon: (
        <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden>
          <path d="M4 4.5h12a1.5 1.5 0 0 1 1.5 1.5v6a1.5 1.5 0 0 1-1.5 1.5H9l-3.5 3v-3H4A1.5 1.5 0 0 1 2.5 12V6A1.5 1.5 0 0 1 4 4.5z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      ),
    },
    {
      id: "qr",
      label: "QR Pendaftaran",
      ikon: (
        <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden>
          <rect x="3" y="3" width="5.5" height="5.5" rx="1.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <rect x="11.5" y="3" width="5.5" height="5.5" rx="1.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <rect x="3" y="11.5" width="5.5" height="5.5" rx="1.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <rect x="11.5" y="11.5" width="2.5" height="2.5" fill="currentColor" />
          <rect x="15" y="11.5" width="2" height="2.5" fill="currentColor" />
          <rect x="11.5" y="15" width="5.5" height="2" fill="currentColor" />
        </svg>
      ),
    },
    {
      id: "penilaian",
      label: "Penilaian",
      ikon: (
        <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden>
          <rect x="4" y="2.8" width="12" height="14.8" rx="2" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <path d="M7 7.5l1.4 1.4L11 6.3M7 12.5l1.4 1.4 2.6-2.6" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M12.8 8h1.2M12.8 13h1.2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      ),
    },
    {
      id: "konsultasi",
      label: "Konsultasi",
      jumlah: konsultasiMenunggu || undefined,
      badgeTone: "bg-lemon text-ink",
      ikon: (
        <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden>
          <path d="M3.5 3.5h8A1.5 1.5 0 0 1 13 5v4a1.5 1.5 0 0 1-1.5 1.5H7L4.5 13v-2.5h-1A1.5 1.5 0 0 1 2 9V5a1.5 1.5 0 0 1 1.5-1.5z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M15.5 8h1A1.5 1.5 0 0 1 18 9.5v4a1.5 1.5 0 0 1-1.5 1.5h-1v2.5L13 15H9.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
    },
    {
      id: "spp",
      label: "Pembayaran SPP",
      jumlah: sppMenunggu || undefined,
      badgeTone: "bg-lemon text-ink",
      ikon: (
        <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden>
          <rect x="2.5" y="5" width="15" height="11" rx="2.4" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <path d="M2.5 8.5h15M5.5 12.8h3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      ),
    },
    {
      id: "indikator",
      label: "Indikator & Periode",
      ikon: (
        <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden>
          <rect x="3" y="4" width="14" height="13" rx="2.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <path d="M3 8h14M7 2.5v3M13 2.5v3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M6.5 11.5h3M6.5 14h6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      ),
    },
    {
      id: "kelulusan",
      label: "Kelulusan",
      ikon: (
        <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden>
          <path d="M10 3.5L2 7.5l8 4 8-4z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M5.5 9.3v3.9c1.2 1.4 2.7 2.1 4.5 2.1s3.3-.7 4.5-2.1V9.3M17 7.8v4.4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
    },
    {
      id: "profil",
      label: "Profil Saya",
      ikon: (
        <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden>
          <circle cx="10" cy="7" r="3.2" fill="currentColor" />
          <path d="M4 17c.8-3 3.2-4.5 6-4.5s5.2 1.5 6 4.5" fill="currentColor" opacity="0.55" />
        </svg>
      ),
    },
    {
      id: "akun",
      label: "Akun Pengguna",
      ikon: (
        <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden>
          <rect x="4" y="9" width="12" height="8.5" rx="2.2" fill="none" stroke="currentColor" strokeWidth="1.9" />
          <path d="M7 9V6.5a3 3 0 0 1 6 0V9" fill="none" stroke="currentColor" strokeWidth="1.9" />
          <circle cx="10" cy="13" r="1.3" fill="currentColor" />
        </svg>
      ),
    },
    {
      id: "log",
      label: "Log Aktivitas",
      ikon: (
        <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden>
          <circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" strokeWidth="1.9" />
          <path d="M10 6v4l2.6 1.8" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
        </svg>
      ),
    },
  ];

  // Menu dikelompokkan dan tiap grup bisa dilipat (dropdown) supaya sidebar tidak ramai. Guru hanya melihat MENU_GURU.
  const bolehMenu = (id: MenuAdmin) => admin || MENU_GURU.includes(id);
  const kelompokMenu: { id: string; judul: string | null; menu: typeof navMenu }[] = [
    { id: "utama", judul: null, menu: navMenu.filter((m) => m.id === "ringkasan") },
    { id: "pendaftaran", judul: "Pendaftaran", menu: navMenu.filter((m) => ["pendaftaran", "jadwal", "qr"].includes(m.id)) },
    { id: "siswa", judul: "Siswa & Kelas", menu: navMenu.filter((m) => ["kelas", "siswa", "absensi", "spp", "kelulusan"].includes(m.id)) },
    { id: "rapot", judul: "Rapot", menu: navMenu.filter((m) => ["penilaian", "konsultasi", "indikator"].includes(m.id)) },
    { id: "konten", judul: "Konten Website", menu: navMenu.filter((m) => ["konten", "guru", "berita", "testimoni"].includes(m.id)) },
    { id: "pengaturan", judul: "Pengaturan", menu: navMenu.filter((m) => ["profil", "akun", "log"].includes(m.id)) },
  ]
    .map((k) => ({ ...k, menu: k.menu.filter((m) => bolehMenu(m.id)) }))
    .filter((k) => k.menu.length > 0);

  const judulHalaman: Record<MenuAdmin, { judul: string; subjudul: string }> = {
    ringkasan: {
      judul: "Ringkasan",
      subjudul: "Gambaran cepat siswa, progres rapot, kelulusan, dan pendaftaran yang perlu ditindaklanjuti.",
    },
    pendaftaran: {
      judul: "Pendaftaran",
      subjudul: "Cari, saring, ubah status, dan hubungi pendaftar. Data bisa diekspor ke CSV.",
    },
    konten: {
      judul: "Konten Website",
      subjudul: "Ubah biaya, fasilitas, bonus, dan foto galeri yang tampil di website.",
    },
    jadwal: {
      judul: "Jadwal & Slot",
      subjudul: `Atur hari, sesi, dan angka slot. Saat ini ${ringkas.kosong} dari ${ringkas.kapasitas} kursi kosong.`,
    },
    kelas: {
      judul: "Isi Kelas",
      subjudul: "Lihat siapa saja di tiap sesi dan pengajar, pindahkan atau nonaktifkan anak, dan unduh jadwal kelas (PDF).",
    },
    siswa: {
      judul: "Data Siswa",
      subjudul: "Data master anak: tambah, impor, dan ekspor data anak; atur sesi, akun orang tua, nonaktif, keluar, dan aktifkan lagi.",
    },
    absensi: {
      judul: "Absensi Siswa",
      subjudul: "Catat kehadiran harian anak (Hadir, Tidak Hadir, Izin) per kelas dan sesi guru.",
    },
    penilaian: {
      judul: "Penilaian",
      subjudul: "Isi nilai tiap anak per periode, tulis catatan, lalu terbitkan supaya terlihat orang tua.",
    },
    konsultasi: {
      judul: "Konsultasi",
      subjudul: "Jawab pengajuan orang tua setelah pembagian rapot, atau ajukan konsultasi ke orang tua kapan saja bila perlu.",
    },
    spp: {
      judul: "Pembayaran SPP",
      subjudul: "Cek bukti dari orang tua, catat pembayaran cash, dan ingatkan yang belum membayar.",
    },
    kelulusan: {
      judul: "Kelulusan",
      subjudul: "Luluskan anak, terbitkan sertifikat digital, dan pantau akses orang tua alumni (2 tahun setelah lulus).",
    },
    indikator: {
      judul: "Indikator & Periode",
      subjudul: "Atur kemampuan yang dinilai di rapot dan tanggal tiap periode (sekitar 3 bulan).",
    },
    profil: {
      judul: "Profil Saya",
      subjudul: "Ubah nama dan username, ganti kata sandi, dan atur tanda tangan digital untuk rapot dan sertifikat.",
    },
    akun: {
      judul: "Akun Pengguna",
      subjudul: "Atur akun Master dan guru (tambah, kata sandi, nonaktifkan, tanda tangan) serta akun orang tua.",
    },
    log: {
      judul: "Log Aktivitas",
      subjudul: "Siapa melakukan apa dan kapan: masuk, akun, tanda tangan, siswa, dan status pendaftaran.",
    },
    guru: {
      judul: "Profil Guru",
      subjudul: "Kelola daftar pengajar, deskripsi, dan foto profil yang tampil di slide Pengajar halaman utama.",
    },
    berita: {
      judul: "Berita & Update",
      subjudul: "Kelola artikel berita, pengumuman, dan foto kegiatan yang tampil di halaman utama dan menu Berita.",
    },
    testimoni: {
      judul: "Testimoni",
      subjudul: "Tambah dan tayangkan kesan orang tua murid (wajib sudah berizin) di bagian Kata orang tua website.",
    },
    qr: {
      judul: "QR Pendaftaran",
      subjudul: "Cetak poster atau kartu QR yang mengarahkan orang tua langsung ke formulir pendaftaran.",
    },
  };

  function warnaBadgeNotif(jenis: NotifikasiAdmin["jenis"]): string {
    switch (jenis) {
      case "pendaftar_baru":
        return "bg-lemon text-ink";
      case "daftar_tunggu":
        return "bg-lilac text-violet";
      case "dikonfirmasi":
        return "bg-mint text-ok";
      case "konsultasi_baru":
        return "bg-lilac text-violet";
      case "spp_bukti":
        return "bg-mint text-ok";
      case "slot_penuh":
        return "bg-pink text-[#b4235a]";
      default:
        return "bg-lilac text-muted";
    }
  }

  function labelJenisNotif(jenis: NotifikasiAdmin["jenis"]): string {
    switch (jenis) {
      case "pendaftar_baru":
        return "Pendaftar baru";
      case "daftar_tunggu":
        return "Daftar tunggu";
      case "dikonfirmasi":
        return "Mulai belajar";
      case "konsultasi_baru":
        return "Konsultasi";
      case "spp_bukti":
        return "Bukti SPP";
      case "status":
        return "Pembaruan";
      case "slot_penuh":
        return "Slot penuh";
      case "dibatalkan":
        return "Dibatalkan";
      case "dihapus":
        return "Dihapus";
    }
  }

  function pilihMenu(menu: MenuAdmin, subTab?: TabPendaftaran) {
    if (!bolehMenu(menu)) return;
    setMenuAktif(menu);
    if (subTab) setTabPendaftaran(subTab);
    setSidebarMobile(false);
    setNotifDropdown(false);
    scrollKeAtasInstan();
  }

  function tutupSidebar() {
    setSidebarMobile(false);
    setSidebarDesktop(false);
  }

  function renderSidebarContent() {
    const itemKelas = (aktif: boolean) =>
      `flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-[13px] font-bold transition-all duration-200 hover:translate-x-0.5 [&_svg]:h-4 [&_svg]:w-4 ${
        aktif ? "bg-violet text-white shadow-[0_3px_0_0_#3b2594]" : "text-muted hover:bg-lilac-soft hover:text-ink"
      }`;
    return (
      <div className="flex h-full flex-col overflow-y-auto overscroll-contain px-3 py-4" data-lenis-prevent>
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet text-white shadow-[0_3px_0_0_#3b2594]">
              <Logo className="h-5 w-5" />
            </span>
            <p className="font-display text-lg font-bold leading-none text-ink">Lensa Baca</p>
          </div>
          <button
            type="button"
            onClick={tutupSidebar}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-lilac-soft text-ink transition-colors hover:bg-lemon"
            aria-label="Tutup sidebar"
            title="Tutup sidebar"
          >
            <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden>
              <path d="M12.5 5l-5 5 5 5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>

        <nav className="mt-5 space-y-1" aria-label="Navigasi Admin">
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
            const terbuka = grupTerbuka[k.id] ?? (adaAktif || k.id === "pendaftaran");
            return (
              <div key={k.id} className="pt-1">
                <button
                  type="button"
                  onClick={() => setGrupTerbuka((g) => ({ ...g, [k.id]: !terbuka }))}
                  aria-expanded={terbuka}
                  className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-1.5 text-left text-[11px] font-bold uppercase tracking-wider transition-colors hover:bg-lilac-soft ${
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
                          {typeof nav.jumlah === "number" && (
                            <span
                              className={`min-w-5 rounded-full px-1.5 py-px text-center text-[11px] font-bold ${
                                aktif ? "bg-white/20 text-white" : nav.badgeTone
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
              className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-1.5 text-left text-[11px] font-bold uppercase tracking-wider text-muted transition-colors hover:bg-lilac-soft"
            >
              <span>Tautan cepat</span>
              <svg viewBox="0 0 20 20" className={`h-3.5 w-3.5 transition-transform ${grupTerbuka.tautan ? "rotate-180" : ""}`} aria-hidden>
                <path d="M5 8l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <AkordeonSidebar terbuka={Boolean(grupTerbuka.tautan)}>
              <div className="mt-0.5 space-y-0.5">
                <Link href="/daftar" target="_blank" className={`${itemKelas(false)} !justify-start gap-2.5 font-medium`}>
                  <svg viewBox="0 0 20 20" aria-hidden>
                    <path d="M4 4h7v2H6v8h8V9h2v7H4V4zm9 0h3v3h-2V5.4l-4.3 4.3-1.4-1.4L12.6 4H13z" fill="currentColor" />
                  </svg>
                  Form Pendaftaran
                </Link>
                <Link href="/" target="_blank" className={`${itemKelas(false)} !justify-start gap-2.5 font-medium`}>
                  <svg viewBox="0 0 20 20" aria-hidden>
                    <path d="M3 9.5L10 4l7 5.5V17h-5v-4.5H8V17H3V9.5z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                  </svg>
                  Website Utama
                </Link>
              </div>
            </AkordeonSidebar>
          </div>
        </nav>

        <div className="mt-auto pt-4">
          <div className="flex items-center gap-2.5 rounded-xl bg-lilac-soft p-2.5">
            <button
              type="button"
              onClick={() => pilihMenu("profil")}
              title="Buka Profil Saya"
              className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-lg text-left hover:opacity-80"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-violet font-display text-xs font-bold text-white">
                {inisialNama(sesi.nama)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-bold text-ink">{sesi.nama}</span>
                <span className="block truncate text-[11px] text-muted">{labelPeran(sesi.peran)} · {sesi.username}</span>
              </span>
            </button>
            <button
              type="button"
              onClick={logout}
              title="Keluar dari akun"
              aria-label="Keluar dari akun"
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-pink text-ink transition-colors hover:bg-lemon"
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
      <header className="sticky top-0 z-20 flex items-center justify-between gap-2 bg-paper/90 px-3 py-3 backdrop-blur-sm sm:gap-3 sm:px-6 sm:py-3.5 lg:px-8 print:hidden">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => setSidebarMobile(true)}
            className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white text-ink shadow-card hover:bg-lemon lg:hidden"
            aria-label="Buka sidebar"
          >
            <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden>
              <path d="M3 6h14M3 10h14M3 14h14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
          </button>
          <TombolSidebarDesktop terbuka={sidebarDesktop} onToggle={() => setSidebarDesktop((v) => !v)} />
            <div className="min-w-0">
              <h1 className="truncate font-display text-xl font-bold leading-tight text-ink sm:text-2xl md:text-3xl">
                {judulHalaman[menuAktif].judul}
              </h1>
              <p className="hidden truncate text-xs text-muted md:block md:text-sm">{judulHalaman[menuAktif].subjudul}</p>
            </div>
          </div>

          <div className="relative flex shrink-0 items-center gap-2 sm:gap-2.5">
            {/* Tombol Lonceng Notifikasi Pojok Kanan Atas */}
            <button
              ref={notifBtnRef}
              type="button"
              onClick={() => setNotifDropdown((prev) => !prev)}
              className="relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white text-ink shadow-card transition-colors hover:bg-lemon"
              aria-label={`Notifikasi (${unreadCount} belum dibaca)`}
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
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#b4235a] px-1 text-[11px] font-bold text-white">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>

            {notifDropdown && (
              <button
                type="button"
                aria-label="Tutup panel notifikasi"
                onClick={() => setNotifDropdown(false)}
                className="fixed inset-0 z-40 bg-ink/20 sm:bg-transparent"
              />
            )}
            <MenuAsal
              terbuka={notifDropdown}
              asal="atas-kanan"
              jangkarRef={notifBtnRef}
              className="lapis fixed inset-x-3 top-16 z-50 rounded-card bg-white p-4 [--edge:#bba8f2] sm:inset-x-auto sm:absolute sm:right-0 sm:top-full sm:mt-3 sm:w-96"
            >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-display text-lg font-bold text-ink">Notifikasi ({unreadCount})</p>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={() => void tandaiNotifDibaca()}
                        className="cursor-pointer rounded-full bg-lilac px-3 py-1 text-xs font-bold text-violet hover:bg-lemon"
                      >
                        Tandai semua dibaca
                      </button>
                    )}
                  </div>

                  {notifTampil.length === 0 ? (
                    <p className="mt-4 rounded-panel bg-lilac-soft p-4 text-center text-xs text-muted">
                      Belum ada notifikasi aktivitas.
                    </p>
                  ) : (
                    <ul className="mt-3 max-h-[60vh] space-y-2 overflow-y-auto pr-1 sm:max-h-80">
                      {notifTampil.map((n) => (
                        <li key={n.id}>
                          <button
                            type="button"
                            onClick={() => bukaDariNotif(n)}
                            className={`w-full cursor-pointer rounded-panel p-3 text-left transition-colors ${
                              n.dibaca ? "bg-lilac-soft/50 hover:bg-lilac-soft" : "bg-lemon/35 hover:bg-lemon/55"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${warnaBadgeNotif(n.jenis)}`}
                              >
                                {labelJenisNotif(n.jenis)}
                              </span>
                              <span className="text-[10px] text-muted">{formatWaktuIndo(n.dibuatPada)}</span>
                            </div>
                            <p className="mt-1.5 text-xs font-bold text-ink">{n.judul}</p>
                            <p className="mt-0.5 text-[11px] leading-relaxed text-muted">{n.pesan}</p>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
            </MenuAsal>

            <button
              type="button"
              onClick={() => void syncData(false)}
              disabled={refreshing}
              aria-label="Muat ulang data"
              className="chunky inline-flex h-10 cursor-pointer items-center gap-2 rounded-full bg-white px-3 py-2 text-xs font-bold text-ink [--edge:#bba8f2] hover:bg-lemon disabled:opacity-60 sm:px-4 sm:text-sm"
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
            <p className="rounded-panel bg-pink px-4 py-3 text-sm font-bold text-[#b4235a]" role="alert">
              {pesanError}
            </p>
          )}

          {/* Selalu di lapisan paling atas: kata sandi sementara hanya tampil sekali, jangan sampai tertutup panel detail. */}
          {kotakAkun && (
            <div className="fixed inset-0 z-[70] flex items-end justify-center bg-ink/45 p-0 sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label="Akun orang tua">
              <div className="w-full max-w-lg">
                <KotakAkunOrtu info={kotakAkun} onTutup={() => setKotakAkun(null)} />
              </div>
            </div>
          )}

          {/* VIEW 1: RINGKASAN */}
          {menuAktif === "ringkasan" && (
            <>
              {konsultasiMenunggu > 0 && (
                <button
                  type="button"
                  onClick={() => pilihMenu("konsultasi")}
                  className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-panel bg-lemon px-4 py-3 text-left text-sm font-bold text-ink hover:bg-lemon/70"
                >
                  {konsultasiMenunggu} pengajuan konsultasi orang tua perlu dijawab
                  <span className="shrink-0 text-violet">Buka ›</span>
                </button>
              )}
              {sppMenunggu > 0 && (
                <button
                  type="button"
                  onClick={() => pilihMenu("spp")}
                  className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-panel bg-lemon px-4 py-3 text-left text-sm font-bold text-ink hover:bg-lemon/70"
                >
                  {sppMenunggu} bukti pembayaran SPP perlu dicek
                  <span className="shrink-0 text-violet">Buka ›</span>
                </button>
              )}
              <h2 className="font-display text-lg font-bold text-ink sm:text-xl">Pendaftaran</h2>
              <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                <KartuAngka
                  label="Menunggu konfirmasi test"
                  nilai={hitungStatus.menunggu}
                  titik="bg-[#e3a900]"
                  sorot={hitungStatus.menunggu > 0}
                  ket={hitungStatus.menunggu > 0 ? "Jadwalkan test lewat WhatsApp." : "Tidak ada pengajuan baru."}
                  onClick={() => pilihMenu("pendaftaran", "menunggu")}
                />
                <KartuAngka
                  label="Daftar tunggu"
                  nilai={hitungStatus.daftar_tunggu}
                  titik="bg-violet"
                  ket="Tawarkan kursi saat ada yang kosong."
                  onClick={() => pilihMenu("pendaftaran", "daftar_tunggu")}
                />
                <KartuAngka
                  label="Sisa slot"
                  nilai={ringkas.kosong}
                  titik="bg-ok"
                  ket="Kursi kosong di semua sesi."
                  onClick={() => pilihMenu(admin ? "jadwal" : "kelas")}
                />
                <KartuAngka
                  label="Total pengajuan"
                  nilai={items.length}
                  titik="bg-[#e08db3]"
                  ket={`${hitungStatus.mulai_belajar} sudah mulai belajar.`}
                  onClick={() => pilihMenu("pendaftaran", "semua")}
                />
              </div>

              <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
                <section className="lapis min-w-0 rounded-card bg-white p-5 [--edge:#bba8f2] sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="font-display text-xl font-bold text-ink sm:text-2xl">Perlu ditindaklanjuti</h2>
                      <p className="text-xs text-muted sm:text-sm">Pengajuan baru dan daftar tunggu. Hubungi lewat WhatsApp lalu ubah statusnya.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => pilihMenu("pendaftaran", "menunggu")}
                      className="cursor-pointer rounded-full bg-lilac px-3.5 py-1.5 text-xs font-bold text-ink hover:bg-lemon"
                    >
                      Lihat semua ({menungguItems.length})
                    </button>
                  </div>

                  {menungguItems.length === 0 ? (
                    <div className="mt-5 rounded-panel bg-lilac-soft/75 p-6 text-center">
                      <p className="font-display text-lg font-bold text-ink">Tidak ada antrean</p>
                      <p className="mt-1 text-sm text-muted">Pengajuan baru dari halaman /daftar akan muncul di sini.</p>
                    </div>
                  ) : (
                    <ul className="mt-4 space-y-3">
                      {menungguItems.slice(0, 6).map((item, idx) => (
                        <li
                          key={item.id}
                          className="flex flex-col gap-3 rounded-panel bg-lilac-soft/80 p-4 sm:flex-row sm:items-center"
                        >
                          <div className="flex min-w-0 flex-1 items-start gap-3">
                            <span
                              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-display text-sm font-bold ${avatarWarna[idx % avatarWarna.length]}`}
                            >
                              {inisialNama(item.namaAnak)}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                <p className="min-w-0 truncate font-bold text-ink">{item.namaAnak}</p>
                                <Lencana status={item.status} />
                              </div>
                              <p className="truncate text-xs text-muted">
                                {item.namaOrtu}
                                {item.hubungan ? ` (${labelHubungan[item.hubungan]})` : ""} · {item.noHp}
                              </p>
                              <p className="mt-1 truncate text-xs font-medium text-violet">
                                {item.sesiLabel || "Belum pilih sesi"} · kode {item.kode}
                              </p>
                            </div>
                          </div>
                          <div className="flex shrink-0 gap-1 pl-13 sm:pl-0">
                            <a
                              href={waUrl(item)}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={labelWa(item.status)}
                              aria-label={`${labelWa(item.status)}: ${item.namaAnak}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-mint text-ok hover:bg-lemon hover:text-ink"
                            >
                              <IkonWa />
                            </a>
                            <TombolIkon
                              label="Lihat detail"
                              onClick={() => {
                                pilihMenu("pendaftaran", "semua");
                                setSelectedId(item.id);
                              }}
                            >
                              <IkonBuka />
                            </TombolIkon>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                <section className="lapis min-w-0 rounded-card bg-white p-5 [--edge:#7fcfae] sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="font-display text-xl font-bold text-ink sm:text-2xl">Mulai belajar</h2>
                      <p className="text-xs text-muted sm:text-sm">Murid yang sudah aktif mulai belajar di sesi.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => pilihMenu("pendaftaran", "mulai_belajar")}
                      className="cursor-pointer rounded-full bg-mint px-3.5 py-1.5 text-xs font-bold text-ok hover:bg-lemon hover:text-ink"
                    >
                      Lihat ({mulaiBelajarItems.length})
                    </button>
                  </div>

                  {mulaiBelajarItems.length === 0 ? (
                    <div className="mt-5 rounded-panel bg-lilac-soft/75 p-6 text-center">
                      <p className="text-sm text-muted">Belum ada murid yang mulai belajar.</p>
                    </div>
                  ) : (
                    <ul className="mt-4 space-y-3">
                      {mulaiBelajarItems.slice(0, 4).map((item) => (
                        <li key={item.id} className="rounded-panel bg-mint/45 p-3.5">
                          <div className="flex items-center justify-between gap-2">
                            <p className="font-bold text-ink">{item.namaAnak}</p>
                            <Lencana status={item.status} />
                          </div>
                          <p className="mt-0.5 text-xs text-muted">
                            {item.namaOrtu} · {item.sesiLabel}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>

              <h2 className="mt-2 font-display text-lg font-bold text-ink sm:text-xl">Siswa &amp; rapot</h2>
              <RingkasanRapotPanel data={ringkasanR} onBuka={(m) => pilihMenu(m)} />
            </>
          )}

          {/* VIEW 2: PENDAFTARAN */}
          {menuAktif === "pendaftaran" && (
            <div className={`grid min-w-0 gap-6 ${selectedItem ? "xl:grid-cols-[1fr_24rem]" : ""}`}>
              <section className="lapis min-w-0 rounded-card bg-white p-4 [--edge:#bba8f2] sm:p-6">
                <TabPil<TabPendaftaran>
                  label="Status pendaftaran"
                  nilai={tabPendaftaran}
                  onPilih={setTabPendaftaran}
                  opsi={[
                    { id: "semua", label: "Semua", jumlah: items.length },
                    ...STATUS_PENDAFTAR.map((s) => ({ id: s, label: labelStatus[s], jumlah: hitungStatus[s] })),
                  ]}
                />

                {tabPendaftaran === "daftar_tunggu" && (
                  <div className="mt-3 rounded-panel bg-lemon/45 p-3.5 md:p-4">
                    <p className="text-sm font-bold text-ink">Kursi yang bisa ditawarkan</p>
                    {tawaranKursi.length === 0 ? (
                      <p className="mt-1 text-xs text-muted">Belum ada yang menunggu di sesi mana pun.</p>
                    ) : (
                      <ul className="mt-2 space-y-2">
                        {tawaranKursi.map((t) => (
                          <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 rounded-panel bg-white px-3 py-2.5">
                            <div className="min-w-0">
                              <p className="truncate text-sm font-bold text-ink">{t.label}</p>
                              <p className="text-xs text-muted">
                                {t.tunggu.length} menunggu
                                {t.longgarKelas !== null && ` · ${t.longgarKelas} kursi longgar di Isi Kelas`}
                                {` · ${t.kosongWebsite} kosong di website`}
                              </p>
                            </div>
                            {t.kursi > 0 ? (
                              <button
                                type="button"
                                disabled={busyId === t.calon.id}
                                onClick={() => tawarkanKursi(t.calon)}
                                className="cursor-pointer rounded-full bg-mint px-3.5 py-1.5 text-xs font-bold text-ok hover:bg-lemon hover:text-ink disabled:opacity-60"
                              >
                                Tawarkan ke {t.calon.namaAnak} (#{antreanPerId[t.calon.id]?.nomor ?? 1})
                              </button>
                            ) : (
                              <span className="rounded-full bg-lilac px-3 py-1 text-xs font-bold text-muted">Belum ada kursi kosong</span>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                    <p className="mt-2 text-[11px] text-muted">
                      Menawarkan kursi tidak mengubah angka slot di website. Setelah orang tua setuju, ubah statusnya menjadi Mulai
                      belajar; anak langsung masuk ke Isi Kelas.
                    </p>
                  </div>
                )}

                <div className="mt-3 grid grid-cols-2 gap-2 md:mt-4 md:flex md:flex-row md:items-center md:gap-3">
                  <div className="col-span-2 min-w-0 flex-1">
                    <label htmlFor="cari-pendaftaran" className="sr-only">
                      Cari pendaftar
                    </label>
                    <input
                      id="cari-pendaftaran"
                      type="search"
                      placeholder="Cari nama, kode, HP..."
                      value={cari}
                      onChange={(e) => setCari(e.target.value)}
                      className="w-full rounded-panel bg-lilac-soft/85 px-4 py-2.5 text-sm text-ink placeholder:text-muted/70 focus:bg-white focus:outline-none focus:ring-3 focus:ring-violet/35"
                    />
                  </div>
                  <div>
                    <label htmlFor="filter-sesi" className="sr-only">
                      Saring berdasarkan sesi
                    </label>
                    <select
                      id="filter-sesi"
                      value={filterSesi}
                      onChange={(e) => setFilterSesi(e.target.value)}
                      className="w-full rounded-panel bg-lilac-soft/85 px-3 py-2.5 text-sm font-medium text-ink focus:bg-white focus:outline-none focus:ring-3 focus:ring-violet/35 md:w-64"
                    >
                      <option value="">Semua sesi</option>
                      {jadwalLive.map((d) => (
                        <optgroup key={d.pengajar} label={d.pengajar}>
                          {d.sesi.map((s) => (
                            <option key={s.id} value={s.id}>
                              {d.pengajar} · {s.kelas} ({s.mulai}–{s.selesai})
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="filter-sumber" className="sr-only">
                      Saring berdasarkan sumber data
                    </label>
                    <select
                      id="filter-sumber"
                      value={filterSumber}
                      onChange={(e) => setFilterSumber(e.target.value as "" | "form" | "manual")}
                      className="w-full rounded-panel bg-lilac-soft/85 px-3 py-2.5 text-sm font-medium text-ink focus:bg-white focus:outline-none focus:ring-3 focus:ring-violet/35 md:w-44"
                    >
                      <option value="">Semua sumber</option>
                      <option value="form">Formulir online</option>
                      <option value="manual">Input manual</option>
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFormManualTerbuka(true)}
                    className="chunky inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full bg-violet px-4 py-2 text-sm font-bold text-white [--edge:#3b2594] hover:bg-violet-dark md:px-5"
                  >
                    + Tambah manual
                  </button>
                  {admin && (
                    <a
                      href={urlCsv}
                      download
                      className="chunky inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-lemon px-5 py-2 text-sm font-bold text-ink [--edge:#cfa91c] hover:bg-paper"
                    >
                      Ekspor CSV
                    </a>
                  )}
                </div>

                {filteredItems.length === 0 ? (
                  <div className="mt-6 rounded-panel bg-lilac-soft/70 p-8 text-center">
                    <p className="font-display text-xl font-bold text-ink">
                      {items.length === 0 ? "Belum ada pendaftar masuk" : "Tidak ada data yang cocok"}
                    </p>
                    <p className="mt-1.5 text-sm text-muted">
                      {items.length === 0
                        ? "Pengajuan dari halaman /daftar akan muncul di sini."
                        : "Coba ubah kata kunci, status, atau sesi yang dipilih."}
                    </p>
                  </div>
                ) : (
                  <>
                  {/* HP: satu kartu per pendaftar, tanpa tabel yang harus digeser */}
                  <ul className="mt-3 space-y-2 md:hidden">
                    {filteredItems.map((item) => {
                      const usia = hitungUsiaRingkas(item.tanggalLahir);
                      const sesiInfo = item.sesiId ? cariSesiDiJadwal(jadwalLive, item.sesiId) : null;
                      return (
                        <li key={item.id} className="rounded-xl bg-lilac-soft/70 p-3">
                          <button type="button" onClick={() => setSelectedId(item.id)} className="block w-full cursor-pointer text-left">
                            <div className="flex items-start justify-between gap-2">
                              <p className="min-w-0 font-bold leading-tight text-ink">{item.namaAnak}</p>
                              <Lencana status={item.status} className="shrink-0 whitespace-nowrap" />
                            </div>
                            <p className="mt-1 text-xs text-muted">
                              {item.namaOrtu}
                              {item.hubungan ? ` (${labelHubungan[item.hubungan]})` : ""}
                              {usia ? ` · anak ${usia}` : ""}
                            </p>
                            <p className="mt-0.5 text-xs font-medium text-violet">
                              {(item.sesiLabel || "Belum pilih sesi").replace(/\s*\(.*\)$/, "")}
                              {sesiInfo && sesiInfo.kosong === 0 ? " · Penuh" : ""}
                              {antreanPerId[item.id] ? ` · Antrean #${antreanPerId[item.id].nomor}` : ""} · <span className="font-mono font-bold">{item.kode}</span>
                            </p>
                          </button>
                          <div className="mt-2 flex justify-end gap-1">
                            <a
                              href={waUrl(item)}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={labelWa(item.status)}
                              aria-label={`${labelWa(item.status)}: ${item.namaAnak}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-mint text-ok"
                            >
                              <IkonWa />
                            </a>
                            <TombolIkon label="Lihat detail" onClick={() => setSelectedId(item.id)}>
                              <IkonBuka />
                            </TombolIkon>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                  <div className="mt-5 hidden overflow-x-auto rounded-panel bg-lilac-soft/60 md:block">
                    <table className="w-full min-w-[46rem] border-separate border-spacing-0 text-left text-sm">
                      <caption className="sr-only">Daftar pendaftar</caption>
                      <thead>
                        <tr className="text-xs font-bold uppercase tracking-wide text-muted">
                          <th scope="col" className="px-4 py-3">Anak</th>
                          <th scope="col" className="px-4 py-3">Orang tua / wali</th>
                          <th scope="col" className="px-4 py-3">Sesi</th>
                          <th scope="col" className="px-4 py-3">Status</th>
                          <th scope="col" className="px-4 py-3 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredItems.map((item) => {
                          const usia = hitungUsiaRingkas(item.tanggalLahir);
                          const isSelected = selectedId === item.id;
                          const sesiInfo = item.sesiId ? cariSesiDiJadwal(jadwalLive, item.sesiId) : null;
                          const sel = "border-t border-lilac px-4 py-3.5 align-top";
                          return (
                            <tr
                              key={item.id}
                              onClick={() => setSelectedId(isSelected ? null : item.id)}
                              className={`cursor-pointer transition-colors ${isSelected ? "bg-lilac" : "bg-white hover:bg-lemon/20"}`}
                            >
                              <td className={sel}>
                                <p className="font-bold text-ink">{item.namaAnak}</p>
                                <p className="mt-0.5 text-xs text-muted">
                                  <span className="font-mono font-bold tracking-wider">{item.kode}</span>
                                  {usia ? ` · ${usia}` : ""}
                                </p>
                                <span
                                  className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                    item.sumber === "manual" ? "bg-pink text-[#b4235a]" : "bg-lilac text-violet"
                                  }`}
                                >
                                  {item.sumber === "manual" ? "Manual" : "Formulir"}
                                </span>
                              </td>
                              <td className={sel}>
                                <p className="font-medium text-ink">
                                  {item.namaOrtu}
                                  {item.hubungan ? <span className="text-muted"> ({labelHubungan[item.hubungan]})</span> : null}
                                </p>
                                <p className="mt-0.5 text-xs text-muted">{item.noHp}</p>
                              </td>
                              <td className={sel}>
                                <p className="font-medium text-ink">{(item.sesiLabel || "Belum pilih sesi").replace(/\s*\(.*\)$/, "")}</p>
                                {sesiInfo && (
                                  <p className={`mt-0.5 text-xs font-bold ${sesiInfo.kosong > 0 ? "text-ok" : "text-[#b4235a]"}`}>
                                    {sesiInfo.kosong > 0 ? `sisa ${sesiInfo.kosong} slot` : "Penuh"}
                                  </p>
                                )}
                              </td>
                              <td className={sel}>
                                <Lencana status={item.status} className="whitespace-nowrap" />
                                {antreanPerId[item.id] && (
                                  <p className="mt-1 text-[11px] font-bold text-violet">
                                    Antrean #{antreanPerId[item.id].nomor}
                                    {item.ditawariPada ? " · sudah ditawari" : ""}
                                  </p>
                                )}
                              </td>
                              <td className={`${sel} text-right`}>
                                <div className="flex flex-wrap items-center justify-end gap-2">
                                  <a
                                    href={waUrl(item)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={(e) => e.stopPropagation()}
                                    className="whitespace-nowrap rounded-full bg-mint px-3.5 py-1.5 text-xs font-bold text-ok hover:bg-lemon hover:text-ink"
                                  >
                                    WhatsApp
                                  </a>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedId(isSelected ? null : item.id);
                                    }}
                                    className="cursor-pointer rounded-full bg-lilac px-3.5 py-1.5 text-xs font-bold text-ink hover:bg-lemon"
                                  >
                                    {isSelected ? "Tutup" : "Detail"}
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  </>
                )}
              </section>

              {/* Panel detail: bottom sheet di mobile, panel samping di desktop */}
              {selectedItem && (
                <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/45 p-0 sm:items-center sm:p-6 xl:static xl:z-auto xl:block xl:bg-transparent xl:p-0">
                  <button
                    type="button"
                    aria-label="Tutup detail"
                    onClick={() => setSelectedId(null)}
                    className="fixed inset-0 xl:hidden"
                  />
                  <aside className="lapis relative z-10 max-h-[88vh] w-full overflow-y-auto rounded-t-card rounded-b-none bg-white p-5 [--edge:#bba8f2] sm:max-w-lg sm:rounded-card xl:sticky xl:top-24 xl:max-h-none xl:w-auto xl:max-w-none">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Lencana status={selectedItem.status} className="text-xs" />
                        <h2 className="mt-3 font-display text-2xl font-bold leading-tight text-ink">{selectedItem.namaAnak}</h2>
                        <p className="mt-1 font-mono text-sm font-bold tracking-wider text-muted">Kode {selectedItem.kode}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedId(null)}
                        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-lilac-soft text-ink hover:bg-lemon"
                        aria-label="Tutup detail"
                      >
                        <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden>
                          <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                        </svg>
                      </button>
                    </div>

                    <div className="mt-4 rounded-panel bg-lemon/40 p-3.5">
                      <label htmlFor="detail-status" className="block text-xs font-bold text-ink">
                        Status pendaftaran
                      </label>
                      <select
                        id="detail-status"
                        value={selectedItem.status}
                        disabled={busyId === selectedItem.id}
                        onChange={(e) => {
                          const baru = e.target.value as StatusPendaftar;
                          const berat = baru === "mulai_belajar" || baru === "ditolak" || baru === "dibatalkan" || selectedItem.status === "mulai_belajar";
                          if (berat) setKonfirmStatus({ id: selectedItem.id, status: baru, yakin: false });
                          else void updatePendaftarApi(selectedItem.id, { status: baru });
                        }}
                        className="mt-1.5 w-full rounded-panel bg-white px-3 py-2.5 text-sm font-bold text-ink focus:outline-none focus:ring-2 focus:ring-violet"
                      >
                        {STATUS_PENDAFTAR.map((s) => (
                          <option key={s} value={s}>
                            {labelStatus[s]}
                          </option>
                        ))}
                      </select>
                      {konfirmStatus?.id === selectedItem.id && (
                        <div role="alertdialog" aria-labelledby="konfirm-status-judul" className="mt-2.5 rounded-panel border-2 border-violet bg-white p-3.5">
                          <p id="konfirm-status-judul" className="text-sm font-bold text-ink">
                            Ubah status {selectedItem.namaAnak} menjadi &ldquo;{labelStatus[konfirmStatus.status]}&rdquo;?
                          </p>
                          <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs leading-snug text-muted">
                            {konfirmStatus.status === "mulai_belajar" && (
                              <>
                                <li>
                                  Anak masuk Data Siswa dan Isi Kelas di sesi <b className="text-ink">{selectedItem.sesiLabel || "yang dipilih"}</b>.
                                </li>
                                <li>Akun orang tua dibuat otomatis; username dan sandi awal hanya tampil sekali.</li>
                                <li>Pastikan anak sudah ikut test dan sesinya sudah benar.</li>
                              </>
                            )}
                            {konfirmStatus.status === "ditolak" && <li>Orang tua akan melihat status Ditolak saat cek status pendaftaran.</li>}
                            {konfirmStatus.status === "dibatalkan" && <li>Pengajuan ditandai batal dan keluar dari antrean.</li>}
                            {selectedItem.status === "mulai_belajar" && konfirmStatus.status !== "mulai_belajar" && (
                              <li className="font-bold text-[#b4235a]">Anak dikeluarkan dari Isi Kelas dan akun orang tuanya dinonaktifkan.</li>
                            )}
                          </ul>
                          <label className="mt-2.5 flex cursor-pointer items-start gap-2 text-xs font-bold text-ink">
                            <input
                              type="checkbox"
                              checked={konfirmStatus.yakin}
                              onChange={(e) => setKonfirmStatus({ ...konfirmStatus, yakin: e.target.checked })}
                              className="mt-0.5 h-4 w-4 accent-violet"
                            />
                            Saya sudah memeriksa nama anak dan statusnya benar.
                          </label>
                          <div className="mt-2.5 flex flex-wrap gap-2">
                            <button
                              type="button"
                              disabled={!konfirmStatus.yakin || busyId === selectedItem.id}
                              onClick={() => {
                                const st = konfirmStatus.status;
                                setKonfirmStatus(null);
                                void updatePendaftarApi(selectedItem.id, { status: st });
                              }}
                              className="cursor-pointer rounded-full bg-violet px-4 py-2 text-xs font-bold text-white hover:bg-violet-dark disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              Ya, ubah status
                            </button>
                            <button
                              type="button"
                              onClick={() => setKonfirmStatus(null)}
                              className="cursor-pointer rounded-full bg-lilac-soft px-4 py-2 text-xs font-bold text-ink hover:bg-lemon"
                            >
                              Batal
                            </button>
                          </div>
                        </div>
                      )}
                      <p className="mt-1.5 text-[11px] leading-snug text-muted">
                        Alur: Menunggu konfirmasi test, lalu Daftar tunggu atau Mulai belajar. Mengubah status tidak
                        mengubah angka slot; atur angka di menu Jadwal &amp; Slot.
                      </p>
                    </div>

                    {selectedItem.status === "daftar_tunggu" && (
                      <div className="mt-3 rounded-panel bg-lemon/45 p-3.5">
                        <p className="text-xs font-bold text-ink">
                          Antrean #{antreanPerId[selectedItem.id]?.nomor ?? 1} dari {antreanPerId[selectedItem.id]?.total ?? 1} di sesi ini
                        </p>
                        <p className="mt-0.5 text-[11px] text-muted">
                          {selectedItem.ditawariPada
                            ? `Kursi terakhir ditawarkan ${formatWaktuIndo(selectedItem.ditawariPada)}.`
                            : "Belum pernah ditawari kursi."}
                        </p>
                        <button
                          type="button"
                          disabled={busyId === selectedItem.id}
                          onClick={() => tawarkanKursi(selectedItem)}
                          className="mt-2 w-full cursor-pointer rounded-full bg-mint px-3 py-2 text-xs font-bold text-ok hover:bg-lemon hover:text-ink disabled:opacity-60"
                        >
                          {selectedItem.ditawariPada ? "Tawarkan lagi via WhatsApp" : "Tawarkan kursi via WhatsApp"}
                        </button>
                      </div>
                    )}

                    <div className="mt-3 rounded-panel bg-mint/45 p-3.5">
                      <label htmlFor="detail-sesi" className="block text-xs font-bold text-ok">
                        Sesi kelas
                      </label>
                      <select
                        id="detail-sesi"
                        value={selectedItem.sesiId}
                        disabled={busyId === selectedItem.id}
                        onChange={(e) => void updatePendaftarApi(selectedItem.id, { sesiId: e.target.value })}
                        className="mt-1.5 w-full rounded-panel bg-white px-3 py-2 text-xs font-bold text-ink focus:outline-none focus:ring-2 focus:ring-violet"
                      >
                        {!cariSesiDiJadwal(jadwalLive, selectedItem.sesiId) && (
                          <option value={selectedItem.sesiId}>{selectedItem.sesiLabel || "Sesi sudah dihapus"} (sudah tidak ada)</option>
                        )}
                        {jadwalLive.map((d) => (
                          <optgroup key={d.pengajar} label={d.pengajar}>
                            {d.sesi.map((s) => (
                              <option key={s.id} value={s.id}>
                                {d.pengajar} · {s.kelas} ({s.mulai}–{s.selesai}) · {s.kosong > 0 ? `${s.kosong} kosong` : "Penuh"}
                              </option>
                            ))}
                          </optgroup>
                        ))}
                      </select>
                    </div>

                    <dl className="mt-4 space-y-3 rounded-panel bg-lilac-soft/80 p-4 text-sm">
                      <div>
                        <dt className="text-xs font-medium text-muted">Tempat &amp; tanggal lahir</dt>
                        <dd className="font-bold text-ink">
                          {selectedItem.tempatLahir}, {formatTanggalIndo(selectedItem.tanggalLahir)}
                          {hitungUsiaRingkas(selectedItem.tanggalLahir) ? ` (${hitungUsiaRingkas(selectedItem.tanggalLahir)})` : ""}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs font-medium text-muted">Orang tua / wali</dt>
                        <dd className="font-bold text-ink">
                          {selectedItem.namaOrtu}
                          {selectedItem.hubungan ? ` (${labelHubungan[selectedItem.hubungan]})` : ""}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs font-medium text-muted">No. HP / WhatsApp</dt>
                        <dd className="font-bold text-ink">{selectedItem.noHp}</dd>
                      </div>
                      <div>
                        <dt className="text-xs font-medium text-muted">Alamat</dt>
                        <dd className="font-medium text-ink">{selectedItem.alamat}</dd>
                      </div>
                      <div>
                        <dt className="text-xs font-medium text-muted">Waktu daftar</dt>
                        <dd className="font-medium text-ink">{formatWaktuIndo(selectedItem.dibuatPada)}</dd>
                      </div>
                      <div>
                        <dt className="text-xs font-medium text-muted">Persetujuan penggunaan data</dt>
                        <dd className="font-medium text-ink">{formatWaktuIndo(selectedItem.persetujuanPada)}</dd>
                      </div>
                    </dl>

                    <div className="mt-4">
                      <label htmlFor="catatan-admin" className="block text-xs font-bold text-muted">
                        Catatan internal (hanya terlihat admin)
                      </label>
                      <textarea
                        id="catatan-admin"
                        rows={3}
                        maxLength={500}
                        value={catatan}
                        onChange={(e) => setCatatan(e.target.value)}
                        placeholder="Contoh: Sudah ditelepon, minta dihubungi sore."
                        className="mt-1.5 w-full rounded-panel bg-lilac-soft px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/65 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet"
                      />
                      <button
                        type="button"
                        disabled={busyId === selectedItem.id || catatan.trim() === (selectedItem.catatanAdmin ?? "")}
                        onClick={() => void updatePendaftarApi(selectedItem.id, { catatanAdmin: catatan.trim() })}
                        className="mt-2 cursor-pointer rounded-full bg-lilac px-4 py-2 text-xs font-bold text-ink hover:bg-lemon disabled:cursor-default disabled:opacity-50"
                      >
                        {busyId === selectedItem.id ? "Menyimpan..." : "Simpan catatan"}
                      </button>
                    </div>

                    <div className="mt-4">
                      <label htmlFor="pesan-ortu" className="block text-xs font-bold text-muted">
                        Pesan untuk orang tua (tampil di Cek Status)
                      </label>
                      <textarea
                        id="pesan-ortu"
                        rows={3}
                        maxLength={500}
                        value={pesanOrtu}
                        onChange={(e) => setPesanOrtu(e.target.value)}
                        placeholder="Contoh: Test class dijadwalkan Selasa pukul 10.00."
                        className="mt-1.5 w-full rounded-panel bg-lilac-soft px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/65 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet"
                      />
                      <button
                        type="button"
                        disabled={busyId === selectedItem.id || pesanOrtu.trim() === (selectedItem.pesanOrtu ?? "")}
                        onClick={() => void updatePendaftarApi(selectedItem.id, { pesanOrtu: pesanOrtu.trim() })}
                        className="mt-2 cursor-pointer rounded-full bg-lilac px-4 py-2 text-xs font-bold text-ink hover:bg-lemon disabled:cursor-default disabled:opacity-50"
                      >
                        {busyId === selectedItem.id ? "Menyimpan..." : "Simpan pesan"}
                      </button>
                    </div>

                    <div className="mt-5 space-y-2.5">
                      <a
                        href={waUrl(selectedItem)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`${tombolSekunder} w-full py-2.5 text-sm`}
                      >
                        {labelWa(selectedItem.status)}
                      </a>

                      {!admin ? null : confirmDeleteId === selectedItem.id ? (
                        <div className="flex gap-2 pt-1">
                          <button
                            type="button"
                            disabled={busyId === selectedItem.id}
                            onClick={() => void hapusItem(selectedItem.id)}
                            className="flex-1 cursor-pointer rounded-full bg-[#b4235a] px-3 py-2 text-xs font-bold text-white hover:opacity-90 disabled:opacity-60"
                          >
                            Ya, hapus
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="flex-1 cursor-pointer rounded-full bg-lilac-soft px-3 py-2 text-xs font-bold text-ink hover:bg-lemon"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(selectedItem.id)}
                          className="w-full cursor-pointer rounded-full px-3 py-2 text-xs font-bold text-muted transition-colors hover:bg-pink/50 hover:text-[#b4235a]"
                        >
                          Hapus data pendaftar
                        </button>
                      )}
                    </div>
                  </aside>
                </div>
              )}
            </div>
          )}

          {formManualTerbuka && (
            <PendaftarManualForm
              jadwal={jadwalLive}
              onTutup={() => setFormManualTerbuka(false)}
              onTidakSah={() => router.refresh()}
              onSukses={(item, akunOrtu) => {
                setItems((prev) => [item, ...prev]);
                tampilkanAkunOrtu(item, akunOrtu);
                setFormManualTerbuka(false);
                setTabPendaftaran("semua");
                setFilterSesi("");
                setFilterSumber("");
                setSelectedId(item.id);
                void syncData(true);
              }}
            />
          )}

          {/* VIEW 4: KONTEN WEBSITE */}
          {admin && menuAktif === "konten" && (
            <KontenEditor konten={konten} onChange={(k) => setKonten(k)} onTidakSah={() => router.refresh()} />
          )}

          {/* VIEW 5: PROFIL GURU */}
          {admin && menuAktif === "guru" && (
            <GuruEditor konten={konten} onChange={(k) => setKonten(k)} onTidakSah={() => router.refresh()} />
          )}

          {/* VIEW 6: BERITA & UPDATE */}
          {admin && menuAktif === "berita" && (
            <BeritaEditor konten={konten} onChange={(k) => setKonten(k)} onTidakSah={() => router.refresh()} />
          )}

          {/* VIEW 3: JADWAL & SLOT */}
          {admin && menuAktif === "jadwal" && (
            <JadwalEditor
              key={`jadwal-${fokusPengajar?.n ?? 0}`}
              config={config}
              pengajarAwal={fokusPengajar?.nama}
              onLihatKelas={(nama) => lompat("kelas", nama)}
              aktifPerSesi={aktifPerSesi}
              tungguPerSesi={tungguPerSesi}
              onLihatTunggu={(sesiId) => {
                setMenuAktif("pendaftaran");
                setTabPendaftaran("daftar_tunggu");
                setFilterSesi(sesiId);
                setSelectedId(null);
              }}
              onChange={(c) => setConfig(c)}
              onTidakSah={() => router.refresh()}
            />
          )}

          {admin && menuAktif === "testimoni" && (
            <TestimoniEditor konten={konten} onChange={(k) => setKonten(k)} onTidakSah={() => router.refresh()} />
          )}

          {/* VIEW: ISI KELAS */}
          {menuAktif === "kelas" && (
            <KelasEditor
              key={`kelas-${fokusPengajar?.n ?? 0}`}
              config={config}
              pengajarAwal={fokusPengajar?.nama}
              onAturSesi={admin ? (nama) => lompat("jadwal", nama) : undefined}
              onBukaSiswa={bukaDataSiswa}
              onBerubah={() => void syncData(true)}
              onTidakSah={() => router.refresh()}
            />
          )}

          {menuAktif === "siswa" && (
            <SiswaEditor
              key={`siswa-${fokusSiswa?.n ?? 0}`}
              config={config}
              admin={admin}
              pilihAwal={fokusSiswa?.id}
              onBerubah={() => void syncData(true)}
              onTidakSah={() => router.refresh()}
            />
          )}

          {menuAktif === "absensi" && (
            <AbsensiEditor
              config={config}
              admin={admin}
              namaPengajar={sesi.namaPengajar}
              onTidakSah={() => router.refresh()}
            />
          )}

          {menuAktif === "profil" && <ProfilEditor nama={sesi.nama} username={sesi.username} peran={sesi.peran} />}

          {admin && menuAktif === "akun" && (
            <AkunEditor akunSaya={sesi.akunId} daftarPengajar={config.pengajar} onTidakSah={() => router.refresh()} />
          )}

          {admin && menuAktif === "log" && <LogView />}

          {menuAktif === "penilaian" && (
            <PenilaianEditor config={config} admin={admin} onTidakSah={() => router.refresh()} onBukaProfil={() => pilihMenu("profil")} />
          )}

          {menuAktif === "konsultasi" && (
            <KonsultasiEditor
              admin={admin}
              onTidakSah={() => router.refresh()}
              onBerubah={() => void syncData(true)}
              onAturPembagian={() => pilihMenu("indikator")}
            />
          )}

          {admin && menuAktif === "spp" && <SppEditor onTidakSah={() => router.refresh()} onBerubah={() => void syncData(true)} />}

          {admin && menuAktif === "indikator" && <IndikatorPeriodeEditor onTidakSah={() => router.refresh()} />}

          {menuAktif === "kelulusan" && (
            <KelulusanEditor
              config={config}
              admin={admin}
              onTidakSah={() => router.refresh()}
              onBukaProfil={() => pilihMenu("profil")}
              onBerubah={() => void syncData(true)}
            />
          )}

          {/* VIEW 5: QR PENDAFTARAN */}
          {admin && menuAktif === "qr" && <QrPendaftaran konten={konten} />}
        </div>
    </KerangkaSidebar>
    <ToastNotif items={toasts} onTutup={tutupToast} />
    </>
  );
}
