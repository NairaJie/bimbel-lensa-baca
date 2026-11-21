"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Logo, tombolSekunder, tombolTerang, tombolUtama } from "@/components/BrandMark";
import { hariBelajar, kontak } from "@/content/lembaga";
import { formatTanggalIndo, formatWaktuIndo, hitungUsiaRingkas, keNomorWa } from "@/lib/formatPendaftar";
import type { NotifikasiAdmin } from "@/lib/notifStore";
import type { Pendaftar, StatusPendaftar } from "@/lib/pendaftarStore";
import { cariSesiDiJadwal, formatLabelSesi, hitungJadwalDenganTerisi, type SlotConfigShape } from "@/lib/slotHelper";

type MenuAdmin = "ringkasan" | "pendaftaran" | "slot";
type TabPendaftaran = "semua" | StatusPendaftar;

type SlotFormState = {
  id?: string;
  hari: string;
  mulai: string;
  selesai: string;
  kelas: string;
  usia: string;
  kapasitas: number;
  terisiDasar: number;
};

const avatarWarna = ["bg-pink text-violet", "bg-mint text-ok", "bg-lemon text-ink", "bg-lilac text-violet"];

function inisialNama(nama: string): string {
  const bagian = nama.trim().split(/\s+/);
  if (!bagian[0]) return "?";
  if (bagian.length === 1) return bagian[0].slice(0, 1).toUpperCase();
  return `${bagian[0][0]}${bagian[1][0]}`.toUpperCase();
}

const slotFormKosong: SlotFormState = {
  hari: "Senin",
  mulai: "09.00",
  selesai: "10.00",
  kelas: "Kelas Pra Sekolah",
  usia: "4–6 tahun",
  kapasitas: 6,
  terisiDasar: 0,
};

export default function AdminDashboard({
  initialItems,
  initialNotifs,
  initialSlots,
  username,
}: {
  initialItems: Pendaftar[];
  initialNotifs: NotifikasiAdmin[];
  initialSlots: SlotConfigShape[];
  username: string;
}) {
  const router = useRouter();
  const [items, setItems] = useState<Pendaftar[]>(initialItems);
  const [notifs, setNotifs] = useState<NotifikasiAdmin[]>(initialNotifs);
  const [slotConfigs, setSlotConfigs] = useState<SlotConfigShape[]>(initialSlots);

  const [menuAktif, setMenuAktif] = useState<MenuAdmin>("ringkasan");
  const [tabPendaftaran, setTabPendaftaran] = useState<TabPendaftaran>("semua");
  const [sidebarDesktop, setSidebarDesktop] = useState(true);
  const [sidebarMobile, setSidebarMobile] = useState(false);
  const [notifDropdown, setNotifDropdown] = useState(false);

  const [cari, setCari] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [pesanError, setPesanError] = useState("");
  const [confirmModal, setConfirmModal] = useState<{
    item: Pendaftar;
    sesiId: string;
    catatan: string;
  } | null>(null);
  const [konfirmasiSukses, setKonfirmasiSukses] = useState<{
    namaAnak: string;
    namaOrtu: string;
    waUrl: string;
  } | null>(null);

  // State tambah / edit slot sesi kelas
  const [slotFormOpen, setSlotFormOpen] = useState(false);
  const [slotForm, setSlotForm] = useState<SlotFormState>(slotFormKosong);
  const [slotSaving, setSlotSaving] = useState(false);
  const [slotError, setSlotError] = useState("");
  const [confirmDeleteSlotId, setConfirmDeleteSlotId] = useState<string | null>(null);

  const menungguItems = useMemo(() => items.filter((item) => item.status === "menunggu"), [items]);
  const dikonfirmasiItems = useMemo(() => items.filter((item) => item.status === "dikonfirmasi"), [items]);
  const unreadCount = useMemo(() => notifs.filter((n) => !n.dibaca).length, [notifs]);
  const rasioKonfirmasi = items.length > 0 ? Math.round((dikonfirmasiItems.length / items.length) * 100) : 0;

  const { jadwal: jadwalLive, ringkasSlot: ringkasLive } = useMemo(
    () => hitungJadwalDenganTerisi(items, slotConfigs),
    [items, slotConfigs],
  );

  const filteredItems = useMemo(() => {
    const q = cari.trim().toLowerCase();
    return items.filter((item) => {
      if (tabPendaftaran !== "semua" && item.status !== tabPendaftaran) return false;
      if (!q) return true;
      return (
        item.namaAnak.toLowerCase().includes(q) ||
        item.namaOrtu.toLowerCase().includes(q) ||
        item.noHp.toLowerCase().includes(q) ||
        item.alamat.toLowerCase().includes(q) ||
        (item.sesiLabel ?? "").toLowerCase().includes(q)
      );
    });
  }, [items, tabPendaftaran, cari]);

  const selectedItem = useMemo(
    () => items.find((item) => item.id === selectedId) ?? null,
    [items, selectedId],
  );

  const syncData = useCallback(
    async (silent = false) => {
      if (!silent) {
        setRefreshing(true);
        setPesanError("");
      }
      try {
        const [resP, resN, resS] = await Promise.all([
          fetch("/api/pendaftar", { cache: "no-store" }),
          fetch("/api/admin/notifikasi", { cache: "no-store" }),
          fetch("/api/admin/slots", { cache: "no-store" }),
        ]);
        if (resP.status === 401 || resN.status === 401 || resS.status === 401) {
          router.refresh();
          return;
        }
        if (resP.ok) {
          const dataP = (await resP.json()) as { items: Pendaftar[] };
          setItems(dataP.items);
        }
        if (resN.ok) {
          const dataN = (await resN.json()) as { items: NotifikasiAdmin[] };
          setNotifs(dataN.items);
        }
        if (resS.ok) {
          const dataS = (await resS.json()) as { slots: SlotConfigShape[] };
          setSlotConfigs(dataS.slots);
        }
      } catch {
        if (!silent) {
          setPesanError("Gagal memuat ulang data dari server.");
        }
      } finally {
        if (!silent) setRefreshing(false);
      }
    },
    [router],
  );

  useEffect(() => {
    const timer = setInterval(() => {
      void syncData(true);
    }, 15000);
    return () => clearInterval(timer);
  }, [syncData]);

  async function tandaiNotifDibaca(id?: string) {
    try {
      const res = await fetch("/api/admin/notifikasi", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(id ? { id } : {}),
      });
      if (res.ok) {
        const data = (await res.json()) as { items: NotifikasiAdmin[] };
        setNotifs(data.items);
      }
    } catch {
      // Abaikan
    }
  }

  function bukaDariNotif(notif: NotifikasiAdmin) {
    void tandaiNotifDibaca(notif.id);
    setNotifDropdown(false);
    if (notif.pendaftarId && items.some((it) => it.id === notif.pendaftarId)) {
      setMenuAktif("pendaftaran");
      setTabPendaftaran("semua");
      setSelectedId(notif.pendaftarId);
    }
  }

  async function updatePendaftarApi(
    id: string,
    patch: { status?: StatusPendaftar; sesiId?: string; catatanKonfirmasi?: string },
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
      const data = (await res.json().catch(() => ({}))) as { error?: string; item?: Pendaftar };
      if (!res.ok || !data.item) {
        setPesanError(data.error || "Gagal memperbarui data pendaftar.");
        return null;
      }
      setItems((prev) => prev.map((it) => (it.id === id ? data.item! : it)));
      void syncData(true);
      return data.item;
    } catch {
      setPesanError("Gagal terhubung ke server. Coba lagi.");
      return null;
    } finally {
      setBusyId(null);
    }
  }

  function buatPesanWaOrtu(params: {
    namaOrtu: string;
    namaAnak: string;
    sesiLabel: string;
    status: StatusPendaftar;
    catatan?: string;
  }): string {
    if (params.status !== "dikonfirmasi") {
      return [
        `Halo Ayah/Bunda ${params.namaOrtu},`,
        `Terima kasih sudah mengajukan pendaftaran *${params.namaAnak}* di Bimbel Lensa Baca untuk sesi *${params.sesiLabel || "yang dipilih"}*.`,
        `Kami sedang mengecek ketersediaan slot dan jadwal *test class gratis*. Kapan waktu yang pas bagi Ayah/Bunda?`,
      ].join("\n\n");
    }

    const baris = [
      `Halo Ayah/Bunda ${params.namaOrtu},`,
      `Kabar baik! Pendaftaran *${params.namaAnak}* di *Bimbel Lensa Baca* sudah kami *KONFIRMASI*.`,
      `*Rincian Slot Belajar:*\n• Nama Murid: ${params.namaAnak}\n• Sesi Kelas: ${params.sesiLabel}\n• Lokasi: ${kontak.alamat}`,
    ];

    if (params.catatan?.trim()) {
      baris.push(`*Informasi / Jadwal Test Class:*\n${params.catatan.trim()}`);
    } else {
      baris.push(
        `Silakan datang sesuai jadwal yang disepakati untuk mengikuti *test class gratis*. Buku tulis kotak dan perlengkapan tulis sudah disediakan gratis oleh Lensa Baca.`,
      );
    }

    baris.push(`Sampai jumpa di kelas ceria Lensa Baca! Terima kasih.`);
    return baris.join("\n\n");
  }

  function buatUrlWaOrtu(item: Pendaftar, catatanOverride?: string): string {
    const pesan = buatPesanWaOrtu({
      namaOrtu: item.namaOrtu,
      namaAnak: item.namaAnak,
      sesiLabel: item.sesiLabel,
      status: item.status,
      catatan: catatanOverride ?? item.catatanKonfirmasi,
    });
    return `https://wa.me/${keNomorWa(item.noHp)}?text=${encodeURIComponent(pesan)}`;
  }

  function bukaModalKonfirmasi(item: Pendaftar) {
    setPesanError("");
    setConfirmModal({
      item,
      sesiId: item.sesiId,
      catatan: item.catatanKonfirmasi ?? "",
    });
  }

  async function jalankanKonfirmasi() {
    if (!confirmModal) return;
    const { item, sesiId, catatan } = confirmModal;
    const updated = await updatePendaftarApi(item.id, {
      status: "dikonfirmasi",
      sesiId,
      catatanKonfirmasi: catatan.trim(),
    });
    if (!updated) return;

    const waUrl = buatUrlWaOrtu(updated, catatan.trim());
    setConfirmModal(null);
    setKonfirmasiSukses({
      namaAnak: updated.namaAnak,
      namaOrtu: updated.namaOrtu,
      waUrl,
    });
    window.open(waUrl, "_blank", "noopener,noreferrer");
  }

  async function hapusItem(id: string) {
    setBusyId(id);
    setPesanError("");
    try {
      const res = await fetch(`/api/pendaftar/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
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

  function bukaFormTambahSlot() {
    setSlotForm(slotFormKosong);
    setSlotError("");
    setSlotFormOpen(true);
  }

  function bukaFormEditSlot(cfg: SlotConfigShape) {
    setSlotForm({
      id: cfg.id,
      hari: cfg.hari,
      mulai: cfg.mulai,
      selesai: cfg.selesai,
      kelas: cfg.kelas,
      usia: cfg.usia,
      kapasitas: cfg.kapasitas,
      terisiDasar: cfg.terisiDasar,
    });
    setSlotError("");
    setSlotFormOpen(true);
  }

  async function simpanSlot(e: React.FormEvent) {
    e.preventDefault();
    setSlotSaving(true);
    setSlotError("");
    try {
      const isEdit = Boolean(slotForm.id);
      const res = await fetch("/api/admin/slots", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(slotForm),
      });
      if (res.status === 401) {
        router.refresh();
        return;
      }
      const data = (await res.json().catch(() => ({}))) as { error?: string; slots?: SlotConfigShape[] };
      if (!res.ok || !data.slots) {
        setSlotError(data.error || "Gagal menyimpan sesi kelas.");
        return;
      }
      setSlotConfigs(data.slots);
      setSlotFormOpen(false);
      void syncData(true);
    } catch {
      setSlotError("Gagal terhubung ke server.");
    } finally {
      setSlotSaving(false);
    }
  }

  async function hapusSlot(id: string) {
    setSlotSaving(true);
    setPesanError("");
    try {
      const res = await fetch("/api/admin/slots", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (res.status === 401) {
        router.refresh();
        return;
      }
      const data = (await res.json().catch(() => ({}))) as { error?: string; slots?: SlotConfigShape[] };
      if (!res.ok || !data.slots) {
        setPesanError(data.error || "Gagal menghapus sesi.");
        return;
      }
      setSlotConfigs(data.slots);
      setConfirmDeleteSlotId(null);
    } catch {
      setPesanError("Gagal menghapus sesi kelas.");
    } finally {
      setSlotSaving(false);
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
      id: "slot",
      label: "Slot Sesi Kelas",
      jumlah: ringkasLive.kosong,
      badgeTone: "bg-mint text-ok",
      ikon: (
        <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden>
          <rect x="3" y="4.5" width="14" height="12.5" rx="3" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="M7 2.5v3M13 2.5v3M3 8.5h14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      ),
    },
  ];

  const judulHalaman: Record<MenuAdmin, { judul: string; subjudul: string }> = {
    ringkasan: {
      judul: "Ringkasan",
      subjudul: "Pantau pendaftar baru masuk dan antrean konfirmasi slot kelas.",
    },
    pendaftaran: {
      judul: "Pendaftaran",
      subjudul: "Kelola semua pengajuan, antrean konfirmasi, dan murid yang sudah dikonfirmasi.",
    },
    slot: {
      judul: "Slot Sesi Kelas",
      subjudul: `Tambah, ubah, atau edit jadwal sesi. Total ${ringkasLive.kosong} dari ${ringkasLive.kapasitas} kursi kosong.`,
    },
  };

  function pilihMenu(menu: MenuAdmin, subTab?: TabPendaftaran) {
    setMenuAktif(menu);
    if (subTab) setTabPendaftaran(subTab);
    setSidebarMobile(false);
    setNotifDropdown(false);
  }

  function tutupSidebar() {
    setSidebarMobile(false);
    setSidebarDesktop(false);
  }

  function warnaBadgeNotif(jenis: NotifikasiAdmin["jenis"]): string {
    switch (jenis) {
      case "pendaftar_baru":
        return "bg-lemon text-ink";
      case "dikonfirmasi":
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
        return "Pendaftar Baru";
      case "dikonfirmasi":
        return "Dikonfirmasi";
      case "slot_penuh":
        return "Slot Penuh";
      case "dibatalkan":
        return "Dibatalkan";
      case "dihapus":
        return "Dihapus";
    }
  }

  function renderSidebarContent() {
    return (
      <div className="flex h-full flex-col justify-between overflow-y-auto p-5">
        <div>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-violet text-white shadow-[0_4px_0_0_#3b2594]">
                <Logo className="h-6 w-6" />
              </span>
              <p className="font-display text-xl font-bold leading-none text-ink">Lensa Baca</p>
            </div>
            <button
              type="button"
              onClick={tutupSidebar}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-lilac-soft text-ink transition-colors hover:bg-lemon"
              aria-label="Tutup sidebar"
              title="Tutup sidebar"
            >
              <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden>
                <path
                  d="M12.5 5l-5 5 5 5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>

          <p className="mt-7 px-3 text-[11px] font-bold uppercase tracking-wider text-muted">Menu</p>
          <nav className="mt-2 space-y-1.5" aria-label="Navigasi Admin">
            {navMenu.map((nav) => {
              const aktif = menuAktif === nav.id;
              return (
                <button
                  key={nav.id}
                  type="button"
                  onClick={() => pilihMenu(nav.id)}
                  className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-panel px-3.5 py-2.5 text-left text-sm font-bold transition-colors ${
                    aktif
                      ? "bg-violet text-white shadow-[0_4px_0_0_#3b2594]"
                      : "text-muted hover:bg-lilac-soft hover:text-ink"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    {nav.ikon}
                    <span>{nav.label}</span>
                  </span>
                  {typeof nav.jumlah === "number" && (
                    <span
                      className={`min-w-6 rounded-full px-2 py-0.5 text-center text-xs font-bold ${
                        aktif ? "bg-white/20 text-white" : nav.badgeTone
                      }`}
                    >
                      {nav.jumlah}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <p className="mt-7 px-3 text-[11px] font-bold uppercase tracking-wider text-muted">Tautan Cepat</p>
          <div className="mt-2 space-y-1">
            <Link
              href="/daftar"
              target="_blank"
              className="flex items-center gap-3 rounded-panel px-3.5 py-2.5 text-sm font-medium text-muted transition-colors hover:bg-lilac-soft hover:text-ink"
            >
              <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden>
                <path
                  d="M4 4h7v2H6v8h8V9h2v7H4V4zm9 0h3v3h-2V5.4l-4.3 4.3-1.4-1.4L12.6 4H13z"
                  fill="currentColor"
                />
              </svg>
              Form Pendaftaran
            </Link>
            <Link
              href="/"
              target="_blank"
              className="flex items-center gap-3 rounded-panel px-3.5 py-2.5 text-sm font-medium text-muted transition-colors hover:bg-lilac-soft hover:text-ink"
            >
              <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden>
                <path
                  d="M3 9.5L10 4l7 5.5V17h-5v-4.5H8V17H3V9.5z"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
              </svg>
              Website Utama
            </Link>
          </div>
        </div>

        <div className="mt-6 rounded-panel bg-lilac-soft p-3.5">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-violet font-display text-sm font-bold text-white">
              {inisialNama(username)}
            </span>
            <p className="min-w-0 flex-1 truncate text-sm font-bold text-ink">{username}</p>
          </div>
          <button
            type="button"
            onClick={logout}
            className="mt-3 w-full cursor-pointer rounded-full bg-pink px-4 py-2 text-xs font-bold text-ink transition-colors hover:bg-lemon"
          >
            Keluar dari Akun
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${sidebarDesktop ? "lg:grid lg:grid-cols-[17rem_1fr]" : ""}`}>
      {sidebarMobile && (
        <button
          type="button"
          aria-label="Tutup navigasi"
          onClick={() => setSidebarMobile(false)}
          className="fixed inset-0 z-30 bg-ink/40 lg:hidden"
        />
      )}

      {/* Sidebar Mobile Drawer & Desktop Sidebar (bisa ditutup/buka) */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-72 bg-white shadow-card transition-transform duration-200 ${
          sidebarMobile ? "translate-x-0" : "-translate-x-full"
        } ${
          sidebarDesktop
            ? "lg:sticky lg:top-0 lg:h-screen lg:w-auto lg:translate-x-0 lg:shadow-[4px_0_24px_-12px_rgb(43_35_80/0.15)]"
            : "lg:hidden"
        }`}
      >
        {renderSidebarContent()}
      </aside>

      <div className="flex min-w-0 flex-col">
        {/* Topbar Workspace */}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-2 bg-paper/90 px-3 py-3 backdrop-blur-sm sm:gap-3 sm:px-6 sm:py-3.5 lg:px-8">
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
            {!sidebarDesktop && (
              <button
                type="button"
                onClick={() => setSidebarDesktop(true)}
                className="hidden h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white text-ink shadow-card hover:bg-lemon lg:flex"
                aria-label="Buka sidebar"
                title="Buka sidebar"
              >
                <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden>
                  <path d="M3 6h14M3 10h14M3 14h14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                </svg>
              </button>
            )}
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
              <>
                <button
                  type="button"
                  aria-label="Tutup panel notifikasi"
                  onClick={() => setNotifDropdown(false)}
                  className="fixed inset-0 z-40 bg-ink/20 sm:bg-transparent"
                />
                <div className="lapis fixed inset-x-3 top-16 z-50 rounded-card bg-white p-4 [--edge:#bba8f2] sm:inset-x-auto sm:absolute sm:right-0 sm:top-full sm:mt-3 sm:w-96">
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

                  {notifs.length === 0 ? (
                    <p className="mt-4 rounded-panel bg-lilac-soft p-4 text-center text-xs text-muted">
                      Belum ada notifikasi aktivitas.
                    </p>
                  ) : (
                    <ul className="mt-3 max-h-[60vh] space-y-2 overflow-y-auto pr-1 sm:max-h-80">
                      {notifs.map((n) => (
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
                </div>
              </>
            )}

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

        <div className="flex-1 space-y-6 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
          {pesanError && (
            <p className="rounded-panel bg-pink px-4 py-3 text-sm font-bold text-[#b4235a]" role="alert">
              {pesanError}
            </p>
          )}

          {konfirmasiSukses && (
            <div className="lapis flex flex-col justify-between gap-3 rounded-card bg-mint p-4 [--edge:#7fcfae] sm:flex-row sm:items-center sm:px-6">
              <div>
                <p className="font-bold text-ok">
                  Pendaftaran {konfirmasiSukses.namaAnak} sudah dikonfirmasi!
                </p>
                <p className="text-xs text-ink/80">
                  Klik tombol di samping jika WhatsApp ke {konfirmasiSukses.namaOrtu} belum terbuka otomatis.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <a
                  href={konfirmasiSukses.waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${tombolUtama} px-4 py-2 text-xs`}
                >
                  Kirim Info ke WhatsApp Ortu
                </a>
                <button
                  type="button"
                  onClick={() => setKonfirmasiSukses(null)}
                  className="cursor-pointer rounded-full bg-white px-3.5 py-2 text-xs font-bold text-ink hover:bg-lemon"
                >
                  Tutup
                </button>
              </div>
            </div>
          )}

          {/* VIEW 1: RINGKASAN */}
          {menuAktif === "ringkasan" && (
            <>
              <dl className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
                <div className="lapis rounded-card bg-white p-4 [--edge:#bba8f2] sm:p-5">
                  <dt className="text-xs font-bold text-muted sm:text-sm">Total pengajuan</dt>
                  <dd className="mt-1.5 font-display text-3xl font-bold text-violet sm:text-4xl">{items.length}</dd>
                  <p className="mt-1 text-xs text-muted">Semua formulir masuk</p>
                </div>
                <div className="lapis rounded-card bg-lemon p-4 [--edge:#cfa91c] sm:p-5">
                  <dt className="text-xs font-bold text-ink/80 sm:text-sm">Perlu konfirmasi</dt>
                  <dd className="mt-1.5 font-display text-3xl font-bold text-ink sm:text-4xl">{menungguItems.length}</dd>
                  <p className="mt-1 text-xs text-ink/75">Belum fix masuk kelas</p>
                </div>
                <div className="lapis rounded-card bg-mint p-4 [--edge:#7fcfae] sm:p-5">
                  <dt className="text-xs font-bold text-ok sm:text-sm">Sudah dikonfirmasi</dt>
                  <dd className="mt-1.5 font-display text-3xl font-bold text-ok sm:text-4xl">
                    {dikonfirmasiItems.length}
                  </dd>
                  <p className="mt-1 text-xs text-ok/85">Rasio {rasioKonfirmasi}%</p>
                </div>
                <div className="lapis rounded-card bg-pink p-4 [--edge:#e08db3] sm:p-5">
                  <dt className="text-xs font-bold text-ink/80 sm:text-sm">Sisa slot minggu ini</dt>
                  <dd className="mt-1.5 font-display text-3xl font-bold text-violet sm:text-4xl">
                    {ringkasLive.kosong}
                  </dd>
                  <p className="mt-1 text-xs text-muted">Dari {ringkasLive.kapasitas} kursi</p>
                </div>
              </dl>

              <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
                <section className="lapis rounded-card bg-white p-5 [--edge:#bba8f2] sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="font-display text-xl font-bold text-ink sm:text-2xl">Antrean Perlu Konfirmasi</h2>
                      <p className="text-xs text-muted sm:text-sm">Cek sisa slot kelas lalu konfirmasi atau chat wali.</p>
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
                      <p className="font-display text-lg font-bold text-ink">Antrean konfirmasi kosong</p>
                      <p className="mt-1 text-sm text-muted">
                        Pendaftar baru dari `/daftar` akan muncul otomatis di sini beserta notifikasi lonceng.
                      </p>
                    </div>
                  ) : (
                    <ul className="mt-4 space-y-3">
                      {menungguItems.slice(0, 5).map((item, idx) => {
                        const sesiInfo = item.sesiId ? cariSesiDiJadwal(jadwalLive, item.sesiId) : null;
                        return (
                          <li
                            key={item.id}
                            className="flex flex-col justify-between gap-3 rounded-panel bg-lilac-soft/80 p-4 sm:flex-row sm:items-center"
                          >
                            <div className="flex items-start gap-3">
                              <span
                                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-display text-sm font-bold ${
                                  avatarWarna[idx % avatarWarna.length]
                                }`}
                              >
                                {inisialNama(item.namaAnak)}
                              </span>
                              <div className="min-w-0">
                                <p className="truncate font-bold text-ink">{item.namaAnak}</p>
                                <p className="truncate text-xs text-muted">
                                  Wali: {item.namaOrtu} · {item.noHp}
                                </p>
                                <p className="mt-1 text-xs font-medium text-violet">
                                  {item.sesiLabel || "Belum pilih sesi"}
                                  {sesiInfo && (
                                    <span className={`ml-1.5 font-bold ${sesiInfo.kosong > 0 ? "text-ok" : "text-[#b4235a]"}`}>
                                      ({sesiInfo.kosong > 0 ? `sisa ${sesiInfo.kosong} slot` : "Penuh"})
                                    </span>
                                  )}
                                </p>
                              </div>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                disabled={busyId === item.id}
                                onClick={() => bukaModalKonfirmasi(item)}
                                className="chunky cursor-pointer rounded-full bg-violet px-4 py-1.5 text-xs font-bold text-white [--edge:#3b2594] hover:bg-violet-dark disabled:opacity-60"
                              >
                                {busyId === item.id ? "..." : "Konfirmasi"}
                              </button>
                              <a
                                href={buatUrlWaOrtu(item)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="rounded-full bg-mint px-3.5 py-1.5 text-xs font-bold text-ok hover:bg-lemon hover:text-ink"
                              >
                                Chat WA
                              </a>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>

                <section className="lapis rounded-card bg-white p-5 [--edge:#7fcfae] sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="font-display text-xl font-bold text-ink sm:text-2xl">Baru Dikonfirmasi</h2>
                      <p className="text-xs text-muted sm:text-sm">Murid yang sudah dikonfirmasi masuk sesi.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => pilihMenu("pendaftaran", "dikonfirmasi")}
                      className="cursor-pointer rounded-full bg-mint px-3.5 py-1.5 text-xs font-bold text-ok hover:bg-lemon hover:text-ink"
                    >
                      Lihat semua ({dikonfirmasiItems.length})
                    </button>
                  </div>

                  {dikonfirmasiItems.length === 0 ? (
                    <div className="mt-5 rounded-panel bg-lilac-soft/75 p-6 text-center">
                      <p className="text-sm text-muted">Belum ada pendaftar yang dikonfirmasi.</p>
                    </div>
                  ) : (
                    <ul className="mt-4 space-y-3">
                      {dikonfirmasiItems.slice(0, 5).map((item) => (
                        <li key={item.id} className="rounded-panel bg-mint/45 p-3.5">
                          <div className="flex items-center justify-between gap-2">
                            <p className="font-bold text-ink">{item.namaAnak}</p>
                            <span className="rounded-full bg-mint px-2.5 py-0.5 text-[11px] font-bold text-ok">
                              Dikonfirmasi
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-muted">
                            {item.namaOrtu} · {item.sesiLabel}
                          </p>
                          {item.dikonfirmasiPada && (
                            <p className="mt-1 text-[11px] text-ok">{formatWaktuIndo(item.dikonfirmasiPada)}</p>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>
            </>
          )}

          {/* VIEW 2: PENDAFTARAN (1 MENU GABUNGAN DENGAN PEMISAHAN TAB: SEMUA / PERLU KONFIRMASI / SUDAH DIKONFIRMASI) */}
          {menuAktif === "pendaftaran" && (
            <div className={`grid gap-6 ${selectedItem ? "xl:grid-cols-[1fr_24rem]" : ""}`}>
              <section className="lapis rounded-card bg-white p-4 [--edge:#bba8f2] sm:p-6">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex flex-wrap gap-2" role="tablist" aria-label="Kategori pendaftaran">
                    {(
                      [
                        { id: "semua", label: `Semua Pendaftaran (${items.length})` },
                        { id: "menunggu", label: `Perlu Konfirmasi (${menungguItems.length})` },
                        { id: "dikonfirmasi", label: `Sudah Konfirmasi (${dikonfirmasiItems.length})` },
                      ] as const
                    ).map((tab) => {
                      const aktif = tabPendaftaran === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          role="tab"
                          aria-selected={aktif}
                          onClick={() => setTabPendaftaran(tab.id)}
                          className={`pop cursor-pointer rounded-full px-4 py-2 text-xs font-bold sm:text-sm ${
                            aktif
                              ? "bg-violet text-white shadow-[0_3px_0_0_#3b2594]"
                              : "bg-lilac text-ink hover:bg-lemon"
                          }`}
                        >
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="w-full lg:w-72">
                    <label htmlFor="cari-pendaftaran" className="sr-only">
                      Cari pendaftar
                    </label>
                    <input
                      id="cari-pendaftaran"
                      type="search"
                      placeholder="Cari nama anak, ortu, sesi, HP..."
                      value={cari}
                      onChange={(e) => setCari(e.target.value)}
                      className="w-full rounded-panel bg-lilac-soft/85 px-4 py-2.5 text-sm text-ink placeholder:text-muted/70 focus:bg-white focus:outline-none focus:ring-3 focus:ring-violet/35"
                    />
                  </div>
                </div>

                {filteredItems.length === 0 ? (
                  <div className="mt-6 rounded-panel bg-lilac-soft/70 p-8 text-center">
                    <p className="font-display text-xl font-bold text-ink">
                      {items.length === 0 ? "Belum ada pendaftar masuk" : "Tidak ada data di bagian ini"}
                    </p>
                    <p className="mt-1.5 text-sm text-muted">
                      {items.length === 0
                        ? "Data yang dikirim dari halaman /daftar akan langsung muncul di sini."
                        : "Coba ubah kata kunci pencarian atau pilih tab lainnya di atas."}
                    </p>
                  </div>
                ) : (
                  <ul className="mt-5 space-y-3">
                    {filteredItems.map((item, idx) => {
                      const usia = hitungUsiaRingkas(item.tanggalLahir);
                      const isConfirmed = item.status === "dikonfirmasi";
                      const isSelected = selectedId === item.id;
                      const isBusy = busyId === item.id;
                      const sesiInfo = item.sesiId ? cariSesiDiJadwal(jadwalLive, item.sesiId) : null;

                      return (
                        <li
                          key={item.id}
                          className={`rounded-panel p-4 transition-all ${
                            isSelected
                              ? "bg-lilac ring-2 ring-violet"
                              : isConfirmed
                                ? "bg-mint/45 hover:bg-mint/65"
                                : "bg-lilac-soft/75 hover:bg-lilac-soft"
                          }`}
                        >
                          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <button
                              type="button"
                              onClick={() => setSelectedId(isSelected ? null : item.id)}
                              className="flex min-w-0 flex-1 cursor-pointer items-start gap-3.5 text-left"
                            >
                              <span
                                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-display text-base font-bold ${
                                  avatarWarna[idx % avatarWarna.length]
                                }`}
                              >
                                {inisialNama(item.namaAnak)}
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <p className="font-display text-lg font-bold leading-tight text-ink">
                                    {item.namaAnak}
                                  </p>
                                  <span
                                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                      isConfirmed ? "bg-mint text-ok" : "bg-lemon text-ink"
                                    }`}
                                  >
                                    {isConfirmed ? "Sudah Konfirmasi" : "Perlu Konfirmasi"}
                                  </span>
                                </div>
                                <p className="mt-1 text-xs font-bold text-violet">
                                  {item.sesiLabel || "Belum pilih sesi"}
                                  {sesiInfo && !isConfirmed && (
                                    <span className={`ml-1.5 ${sesiInfo.kosong > 0 ? "text-ok" : "text-[#b4235a]"}`}>
                                      ({sesiInfo.kosong > 0 ? `sisa ${sesiInfo.kosong} slot` : "Penuh"})
                                    </span>
                                  )}
                                </p>
                                <p className="mt-0.5 text-xs text-muted sm:text-sm">
                                  Ortu: <strong className="text-ink">{item.namaOrtu}</strong> · {item.noHp}
                                </p>
                                <p className="mt-0.5 text-xs text-muted">
                                  TTL: {item.tempatLahir}, {formatTanggalIndo(item.tanggalLahir)}
                                  {usia ? ` (${usia})` : ""}
                                </p>
                              </div>
                            </button>

                            <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                              {!isConfirmed ? (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => bukaModalKonfirmasi(item)}
                                  className="chunky cursor-pointer rounded-full bg-violet px-4 py-2 text-xs font-bold text-white [--edge:#3b2594] hover:bg-violet-dark disabled:opacity-60"
                                >
                                  {isBusy ? "..." : "Konfirmasi"}
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void updatePendaftarApi(item.id, { status: "menunggu" })}
                                  className="cursor-pointer rounded-full bg-lemon px-3.5 py-2 text-xs font-bold text-ink hover:bg-paper disabled:opacity-60"
                                >
                                  Batalkan
                                </button>
                              )}

                              <a
                                href={buatUrlWaOrtu(item)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="rounded-full bg-pink px-3.5 py-2 text-xs font-bold text-ink hover:bg-lemon"
                              >
                                Chat WA
                              </a>

                              <button
                                type="button"
                                onClick={() => setSelectedId(isSelected ? null : item.id)}
                                className="cursor-pointer rounded-full bg-white px-3.5 py-2 text-xs font-bold text-ink hover:bg-lemon"
                              >
                                {isSelected ? "Tutup" : "Detail"}
                              </button>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>

              {/* Panel Detail Pendaftar (Bottom sheet/Modal di Mobile & Tablet, Side Panel di Desktop) */}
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
                      <span
                        className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${
                          selectedItem.status === "dikonfirmasi" ? "bg-mint text-ok" : "bg-lemon text-ink"
                        }`}
                      >
                        {selectedItem.status === "dikonfirmasi" ? "Sudah dikonfirmasi" : "Perlu konfirmasi"}
                      </span>
                      <h2 className="mt-3 font-display text-2xl font-bold leading-tight text-ink">
                        {selectedItem.namaAnak}
                      </h2>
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

                  <div className="mt-4 rounded-panel bg-mint/45 p-3.5">
                    <label htmlFor="detail-sesi" className="block text-xs font-bold text-ok">
                      Slot Sesi Kelas
                    </label>
                    <select
                      id="detail-sesi"
                      value={selectedItem.sesiId}
                      disabled={busyId === selectedItem.id}
                      onChange={(e) => void updatePendaftarApi(selectedItem.id, { sesiId: e.target.value })}
                      className="mt-1.5 w-full rounded-panel bg-white px-3 py-2 text-xs font-bold text-ink focus:outline-none focus:ring-2 focus:ring-violet"
                    >
                      {jadwalLive.map((d) => (
                        <optgroup key={d.hari} label={d.hari}>
                          {d.sesi.map((s) => {
                            const penuh = s.kosong <= 0 && s.id !== selectedItem.sesiId;
                            return (
                              <option key={s.id} value={s.id} disabled={penuh}>
                                {d.hari}, {s.mulai}–{s.selesai} · {s.kelas} ({s.kosong} kosong)
                              </option>
                            );
                          })}
                        </optgroup>
                      ))}
                    </select>
                  </div>

                  <dl className="mt-4 space-y-3 rounded-panel bg-lilac-soft/80 p-4 text-sm">
                    <div>
                      <dt className="text-xs font-medium text-muted">Tempat &amp; Tanggal Lahir</dt>
                      <dd className="font-bold text-ink">
                        {selectedItem.tempatLahir}, {formatTanggalIndo(selectedItem.tanggalLahir)}
                        {hitungUsiaRingkas(selectedItem.tanggalLahir)
                          ? ` (${hitungUsiaRingkas(selectedItem.tanggalLahir)})`
                          : ""}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium text-muted">Orang Tua / Wali</dt>
                      <dd className="font-bold text-ink">{selectedItem.namaOrtu}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium text-muted">No. HP / WhatsApp</dt>
                      <dd className="font-bold text-ink">{selectedItem.noHp}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium text-muted">Alamat Lengkap</dt>
                      <dd className="font-medium text-ink">{selectedItem.alamat}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium text-muted">Waktu Daftar</dt>
                      <dd className="font-medium text-ink">{formatWaktuIndo(selectedItem.dibuatPada)}</dd>
                    </div>
                    {selectedItem.dikonfirmasiPada && (
                      <div>
                        <dt className="text-xs font-medium text-ok">Waktu Dikonfirmasi</dt>
                        <dd className="font-bold text-ok">{formatWaktuIndo(selectedItem.dikonfirmasiPada)}</dd>
                      </div>
                    )}
                    {selectedItem.catatanKonfirmasi && (
                      <div>
                        <dt className="text-xs font-medium text-muted">Catatan Konfirmasi</dt>
                        <dd className="font-medium text-ink">{selectedItem.catatanKonfirmasi}</dd>
                      </div>
                    )}
                  </dl>

                  <div className="mt-5 space-y-2.5">
                    {selectedItem.status !== "dikonfirmasi" ? (
                      <button
                        type="button"
                        disabled={busyId === selectedItem.id}
                        onClick={() => bukaModalKonfirmasi(selectedItem)}
                        className={`${tombolUtama} w-full cursor-pointer py-2.5 text-sm disabled:opacity-60`}
                      >
                        {busyId === selectedItem.id ? "Menyimpan..." : "Konfirmasi Pendaftaran"}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busyId === selectedItem.id}
                        onClick={() => void updatePendaftarApi(selectedItem.id, { status: "menunggu" })}
                        className={`${tombolTerang} w-full cursor-pointer py-2.5 text-sm disabled:opacity-60`}
                      >
                        {busyId === selectedItem.id ? "Menyimpan..." : "Kembalikan ke Menunggu"}
                      </button>
                    )}

                    <a
                      href={buatUrlWaOrtu(selectedItem)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`${tombolSekunder} w-full py-2.5 text-sm`}
                    >
                      Chat WhatsApp Ortu
                    </a>

                    {confirmDeleteId === selectedItem.id ? (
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

          {/* VIEW 3: KELOLA SLOT SESI KELAS (TAMBAH / EDIT / HAPUS) */}
          {menuAktif === "slot" && (
            <div className="space-y-6">
              <div className="lapis flex flex-wrap items-center justify-between gap-4 rounded-card bg-white p-5 [--edge:#bba8f2]">
                <div>
                  <p className="font-display text-xl font-bold text-ink">Pengaturan Slot Sesi Kelas</p>
                  <p className="text-sm text-muted">
                    Perubahan slot di sini langsung sinkron dengan halaman utama dan formulir pendaftaran.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={bukaFormTambahSlot}
                  className={`${tombolUtama} w-full cursor-pointer px-5 py-2.5 text-sm sm:w-auto`}
                >
                  + Tambah Sesi Baru
                </button>
              </div>

              {/* Form Tambah / Edit Sesi */}
              {slotFormOpen && (
                <form
                  onSubmit={simpanSlot}
                  className="lapis rounded-card bg-white p-5 [--edge:#7fcfae] sm:p-7"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-2xl font-bold text-ink">
                      {slotForm.id ? "Ubah / Edit Sesi Kelas" : "Tambah Sesi Kelas Baru"}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setSlotFormOpen(false)}
                      className="cursor-pointer rounded-full bg-lilac-soft px-3.5 py-1.5 text-xs font-bold text-ink hover:bg-lemon"
                    >
                      Tutup
                    </button>
                  </div>

                  <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <label htmlFor="slot-hari" className="block text-xs font-bold text-ink">
                        Hari
                      </label>
                      <select
                        id="slot-hari"
                        value={slotForm.hari}
                        onChange={(e) => setSlotForm((prev) => ({ ...prev, hari: e.target.value }))}
                        className="mt-1.5 w-full rounded-panel bg-lilac-soft px-3.5 py-2.5 text-sm font-bold text-ink focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet"
                      >
                        {hariBelajar.map((h) => (
                          <option key={h} value={h}>
                            {h}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="slot-mulai" className="block text-xs font-bold text-ink">
                        Jam Mulai
                      </label>
                      <input
                        id="slot-mulai"
                        type="text"
                        required
                        placeholder="Contoh: 10.00"
                        value={slotForm.mulai}
                        onChange={(e) => setSlotForm((prev) => ({ ...prev, mulai: e.target.value }))}
                        className="mt-1.5 w-full rounded-panel bg-lilac-soft px-3.5 py-2.5 text-sm text-ink focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet"
                      />
                    </div>

                    <div>
                      <label htmlFor="slot-selesai" className="block text-xs font-bold text-ink">
                        Jam Selesai
                      </label>
                      <input
                        id="slot-selesai"
                        type="text"
                        required
                        placeholder="Contoh: 11.00"
                        value={slotForm.selesai}
                        onChange={(e) => setSlotForm((prev) => ({ ...prev, selesai: e.target.value }))}
                        className="mt-1.5 w-full rounded-panel bg-lilac-soft px-3.5 py-2.5 text-sm text-ink focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet"
                      />
                    </div>

                    <div>
                      <label htmlFor="slot-usia" className="block text-xs font-bold text-ink">
                        Rentang Usia
                      </label>
                      <input
                        id="slot-usia"
                        type="text"
                        required
                        placeholder="Contoh: 4–6 tahun"
                        value={slotForm.usia}
                        onChange={(e) => setSlotForm((prev) => ({ ...prev, usia: e.target.value }))}
                        className="mt-1.5 w-full rounded-panel bg-lilac-soft px-3.5 py-2.5 text-sm text-ink focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label htmlFor="slot-kelas" className="block text-xs font-bold text-ink">
                        Nama Kelas
                      </label>
                      <input
                        id="slot-kelas"
                        type="text"
                        required
                        placeholder="Contoh: Kelas Pra Sekolah"
                        value={slotForm.kelas}
                        onChange={(e) => setSlotForm((prev) => ({ ...prev, kelas: e.target.value }))}
                        className="mt-1.5 w-full rounded-panel bg-lilac-soft px-3.5 py-2.5 text-sm text-ink focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet"
                      />
                    </div>

                    <div>
                      <label htmlFor="slot-kapasitas" className="block text-xs font-bold text-ink">
                        Kapasitas Maksimal
                      </label>
                      <input
                        id="slot-kapasitas"
                        type="number"
                        min={1}
                        max={30}
                        required
                        value={slotForm.kapasitas}
                        onChange={(e) => setSlotForm((prev) => ({ ...prev, kapasitas: Number(e.target.value) }))}
                        className="mt-1.5 w-full rounded-panel bg-lilac-soft px-3.5 py-2.5 text-sm text-ink focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet"
                      />
                    </div>

                    <div>
                      <label htmlFor="slot-terisi" className="block text-xs font-bold text-ink">
                        Kursi Terisi Manual
                      </label>
                      <input
                        id="slot-terisi"
                        type="number"
                        min={0}
                        max={slotForm.kapasitas}
                        required
                        value={slotForm.terisiDasar}
                        onChange={(e) => setSlotForm((prev) => ({ ...prev, terisiDasar: Number(e.target.value) }))}
                        className="mt-1.5 w-full rounded-panel bg-lilac-soft px-3.5 py-2.5 text-sm text-ink focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet"
                      />
                    </div>
                  </div>

                  {slotError && (
                    <p className="mt-4 rounded-panel bg-pink/65 px-3.5 py-2 text-sm font-bold text-[#b4235a]">
                      {slotError}
                    </p>
                  )}

                  <div className="mt-5 flex flex-wrap gap-3">
                    <button
                      type="submit"
                      disabled={slotSaving}
                      className={`${tombolUtama} cursor-pointer px-6 py-2.5 text-sm disabled:opacity-60`}
                    >
                      {slotSaving ? "Menyimpan..." : slotForm.id ? "Simpan Perubahan" : "Tambah Sesi"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSlotFormOpen(false)}
                      className="cursor-pointer rounded-full bg-lilac-soft px-5 py-2.5 text-sm font-bold text-ink hover:bg-lemon"
                    >
                      Batal
                    </button>
                  </div>
                </form>
              )}

              {/* Daftar Sesi per Hari */}
              <section className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {jadwalLive.map((hari) => (
                  <div key={hari.hari} className="lapis rounded-card bg-white p-5 [--edge:#bba8f2]">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-display text-2xl font-bold text-ink">{hari.hari}</h2>
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-bold ${
                          hari.kosong > 0 ? "bg-mint text-ok" : "bg-lilac text-muted"
                        }`}
                      >
                        {hari.kosong > 0 ? `${hari.kosong} slot kosong` : "Penuh"}
                      </span>
                    </div>

                    {hari.sesi.length === 0 ? (
                      <p className="mt-4 rounded-panel bg-lilac-soft/70 p-4 text-center text-xs text-muted">
                        Belum ada sesi pada hari {hari.hari}.
                      </p>
                    ) : (
                      <ul className="mt-4 space-y-3">
                        {hari.sesi.map((s) => {
                          const penuh = s.kosong <= 0;
                          const pengajuanMenunggu = menungguItems.filter((m) => m.sesiId === s.id).length;
                          const cfgAsli = slotConfigs.find((c) => c.id === s.id);

                          return (
                            <li
                              key={s.id}
                              className={`rounded-panel p-3.5 ${penuh ? "bg-lilac/65" : "bg-mint/45"}`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <p className="font-display text-lg font-bold text-violet">
                                  {s.mulai}–{s.selesai}
                                </p>
                                <span className={`text-xs font-bold ${penuh ? "text-muted" : "text-ok"}`}>
                                  {s.terisi}/{s.kapasitas} terisi
                                </span>
                              </div>
                              <p className="text-sm font-bold text-ink">{s.kelas}</p>
                              <p className="text-xs text-muted">{s.usia}</p>

                              <div className="mt-2.5 flex items-center justify-between gap-2">
                                <div className="flex flex-wrap gap-1" aria-hidden>
                                  {Array.from({ length: s.kapasitas }, (_, i) => (
                                    <span
                                      key={i}
                                      className={`h-3 w-3 rounded-full border ${
                                        i < s.terisi ? "border-violet bg-violet" : "border-ink bg-lemon"
                                      }`}
                                    />
                                  ))}
                                </div>
                                {pengajuanMenunggu > 0 && (
                                  <span className="rounded-full bg-lemon px-2 py-0.5 text-[11px] font-bold text-ink">
                                    +{pengajuanMenunggu} antrean
                                  </span>
                                )}
                              </div>

                              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-ink/10 pt-2.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    bukaFormEditSlot(
                                      cfgAsli ?? {
                                        id: s.id,
                                        hari: hari.hari,
                                        mulai: s.mulai,
                                        selesai: s.selesai,
                                        kelas: s.kelas,
                                        usia: s.usia,
                                        kapasitas: s.kapasitas,
                                        terisiDasar: s.terisi,
                                      },
                                    )
                                  }
                                  className="cursor-pointer rounded-full bg-white px-3 py-1 text-xs font-bold text-violet hover:bg-lemon hover:text-ink"
                                >
                                  Edit
                                </button>

                                {confirmDeleteSlotId === s.id ? (
                                  <>
                                    <button
                                      type="button"
                                      disabled={slotSaving}
                                      onClick={() => void hapusSlot(s.id)}
                                      className="cursor-pointer rounded-full bg-[#b4235a] px-3 py-1 text-xs font-bold text-white"
                                    >
                                      Ya, hapus
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteSlotId(null)}
                                      className="cursor-pointer rounded-full bg-white px-3 py-1 text-xs font-bold text-ink"
                                    >
                                      Batal
                                    </button>
                                  </>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteSlotId(s.id)}
                                    className="cursor-pointer rounded-full px-3 py-1 text-xs font-bold text-muted hover:bg-pink/60 hover:text-[#b4235a]"
                                  >
                                    Hapus
                                  </button>
                                )}
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                ))}
              </section>
            </div>
          )}
        </div>
      </div>

      {/* Modal Konfirmasi Pendaftaran & Kirim ke WhatsApp Orang Tua */}
      {confirmModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-konfirmasi-judul"
        >
          <div className="lapis max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-card bg-white p-6 [--edge:#bba8f2] sm:p-7">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="modal-konfirmasi-judul" className="font-display text-2xl font-bold text-ink">
                  {confirmModal.item.namaAnak}
                </h2>
                <p className="text-xs text-muted">
                  Orang tua: <strong className="text-ink">{confirmModal.item.namaOrtu}</strong> ·{" "}
                  {confirmModal.item.noHp}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setConfirmModal(null)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-lilac-soft text-ink hover:bg-lemon"
                aria-label="Tutup modal konfirmasi"
              >
                <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden>
                  <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                </svg>
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <label htmlFor="modal-sesi" className="block text-xs font-bold text-ink">
                  Pastikan Slot Sesi Kelas
                </label>
                <select
                  id="modal-sesi"
                  value={confirmModal.sesiId}
                  onChange={(e) =>
                    setConfirmModal((prev) => (prev ? { ...prev, sesiId: e.target.value } : null))
                  }
                  className="mt-1.5 w-full rounded-panel bg-lilac-soft px-3.5 py-2.5 text-sm font-bold text-ink focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet"
                >
                  {jadwalLive.map((d) => (
                    <optgroup key={d.hari} label={d.hari}>
                      {d.sesi.map((s) => {
                        const penuh = s.kosong <= 0;
                        return (
                          <option key={s.id} value={s.id} disabled={penuh}>
                            {d.hari}, {s.mulai}–{s.selesai} · {s.kelas} ({penuh ? "Penuh" : `${s.kosong} kosong`})
                          </option>
                        );
                      })}
                    </optgroup>
                  ))}
                </select>
              </div>

              <div className="rounded-panel bg-lilac-soft/75 p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wide text-muted">
                  Pratinjau Pesan ke WhatsApp Orang Tua
                </p>
                <pre className="mt-2 whitespace-pre-wrap break-words font-sans text-xs leading-relaxed text-ink">
                  {buatPesanWaOrtu({
                    namaOrtu: confirmModal.item.namaOrtu,
                    namaAnak: confirmModal.item.namaAnak,
                    sesiLabel: (() => {
                      const s = cariSesiDiJadwal(jadwalLive, confirmModal.sesiId);
                      return s ? formatLabelSesi(s) : confirmModal.item.sesiLabel;
                    })(),
                    status: "dikonfirmasi",
                    catatan: confirmModal.catatan,
                  })}
                </pre>
              </div>

              <div>
                <label htmlFor="modal-catatan" className="block text-xs font-bold text-ink">
                  Catatan / Jadwal Test Class untuk Orang Tua <span className="font-normal text-muted">(opsional)</span>
                </label>
                <textarea
                  id="modal-catatan"
                  rows={2}
                  placeholder="Contoh: Test class gratis dijadwalkan hari Selasa pukul 10.00 WIB di Ruko Tiban Global ya Bunda."
                  value={confirmModal.catatan}
                  onChange={(e) =>
                    setConfirmModal((prev) => (prev ? { ...prev, catatan: e.target.value } : null))
                  }
                  className="mt-1.5 w-full rounded-panel bg-lilac-soft px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/65 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet"
                />
              </div>
            </div>

            <div className="mt-6">
              <button
                type="button"
                disabled={busyId === confirmModal.item.id}
                onClick={() => void jalankanKonfirmasi()}
                className={`${tombolUtama} w-full cursor-pointer px-6 py-3 text-sm disabled:opacity-60`}
              >
                {busyId === confirmModal.item.id ? "Menyimpan..." : "Konfirmasi"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
