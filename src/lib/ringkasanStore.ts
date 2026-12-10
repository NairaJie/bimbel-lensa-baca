import { sql } from "@/lib/db";
import { listPeriode, periodeBawaan } from "@/lib/periodeStore";
import { hariIniWib } from "@/lib/siswaStore";

// Angka untuk menu Ringkasan dasbor: siswa, rapot periode berjalan, kelulusan, akun orang tua.
export type RingkasanRapot = {
  siswa: { aktif: number; nonaktif: number; alumni: number; keluar: number };
  periode: {
    id: string;
    nama: string;
    selesai: string;
    sisaHari: number;
    ditutup: boolean;
    belumDimulai: number;
    draf: number;
    terbit: number;
    dilewati: number;
    belumDikabari: number; // terbit, WA belum dicatat
    sudahDilihat: number; // terbit dan sudah dibuka orang tua
  } | null;
  kelulusan: { tanpaSertifikat: number; aksesHampirHabis: number };
  akunOrtu: { total: number; belumMasuk: number };
};

const hariAntara = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);

export async function ringkasanRapot(): Promise<RingkasanRapot> {
  const hari = hariIniWib();
  const p = periodeBawaan(await listPeriode());
  const db = sql();

  const [[s], [k], [a], rapot] = await Promise.all([
    db<{ aktif: number; nonaktif: number; alumni: number; keluar: number }[]>`
      select count(*) filter (where status = 'aktif')::int as aktif,
        count(*) filter (where status = 'nonaktif')::int as nonaktif,
        count(*) filter (where status = 'lulus')::int as alumni,
        count(*) filter (where status = 'keluar')::int as keluar
      from siswa`,
    db<{ tanpa_sertifikat: number; hampir_habis: number }[]>`
      select count(*) filter (where s.status = 'lulus' and c.id is null)::int as tanpa_sertifikat,
        count(*) filter (where s.status in ('lulus', 'keluar') and s.akses_sampai between ${hari}::date and ${hari}::date + 30)::int as hampir_habis
      from siswa s left join sertifikat c on c.siswa_id = s.id`,
    db<{ total: number; belum_masuk: number }[]>`
      select count(*)::int as total, count(*) filter (where k.login_terakhir is null)::int as belum_masuk
      from akun k join siswa s on s.id = k.siswa_id
      where k.peran = 'ortu' and k.aktif and s.status = 'aktif'`,
    p
      ? db<{ belum: number; draf: number; terbit: number; dilewati: number; belum_wa: number; dilihat: number }[]>`
          select count(*) filter (where r.id is null)::int as belum,
            count(*) filter (where r.status = 'draf')::int as draf,
            count(*) filter (where r.status = 'terbit')::int as terbit,
            count(*) filter (where r.status = 'dilewati')::int as dilewati,
            count(*) filter (where r.status = 'terbit' and r.wa_dikirim_pada is null)::int as belum_wa,
            count(*) filter (where r.status = 'terbit' and r.dilihat_ortu_pada is not null)::int as dilihat
          from siswa s left join rapot r on r.siswa_id = s.id and r.periode_id = ${p.id}
          where s.status = 'aktif' or r.id is not null`
      : Promise.resolve([]),
  ]);

  const r = rapot[0];
  return {
    siswa: { aktif: Number(s.aktif), nonaktif: Number(s.nonaktif), alumni: Number(s.alumni), keluar: Number(s.keluar) },
    periode:
      p && r
        ? {
            id: p.id,
            nama: p.nama,
            selesai: p.selesai,
            sisaHari: hariAntara(hari, p.selesai),
            ditutup: p.ditutup,
            belumDimulai: Number(r.belum),
            draf: Number(r.draf),
            terbit: Number(r.terbit),
            dilewati: Number(r.dilewati),
            belumDikabari: Number(r.belum_wa),
            sudahDilihat: Number(r.dilihat),
          }
        : null,
    kelulusan: { tanpaSertifikat: Number(k.tanpa_sertifikat), aksesHampirHabis: Number(k.hampir_habis) },
    akunOrtu: { total: Number(a.total), belumMasuk: Number(a.belum_masuk) },
  };
}
