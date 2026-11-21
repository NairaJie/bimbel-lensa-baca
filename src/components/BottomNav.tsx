import Link from "next/link";

// Menu bawah khusus HP: tombol-tombol utama selalu terjangkau ibu jari. Tidak tampil di tablet/desktop.
const item = "flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 text-[11px] font-bold text-muted active:bg-lilac";

function Ikon({ children }: { children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {children}
    </svg>
  );
}

export default function BottomNav() {
  return (
    <nav
      aria-label="Menu cepat"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-lilac bg-white/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5 shadow-[0_-8px_24px_-12px_rgb(43_35_80/0.25)] backdrop-blur md:hidden"
    >
      <ul className="mx-auto flex max-w-md items-end gap-1">
        <li className="flex flex-1">
          <a href="#slot" className={item}>
            <Ikon>
              <rect x="3.5" y="5" width="17" height="15" rx="3.5" />
              <path d="M8 3v4M16 3v4M3.5 10h17" />
            </Ikon>
            Slot
          </a>
        </li>
        <li className="flex flex-1">
          <a href="#program" className={item}>
            <Ikon>
              <path d="M4 5.5C7 4 9.5 4.3 12 6c2.5-1.7 5-2 8-.5V19c-3-1.5-5.5-1.2-8 .5-2.5-1.7-5-2-8-.5z" />
              <path d="M12 6v13.5" />
            </Ikon>
            Kelas
          </a>
        </li>
        <li className="flex flex-1">
          <Link
            href="/daftar"
            className="chunky -mt-4 flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl bg-violet px-1 text-[11px] font-bold text-white [--edge:#3b2594]"
          >
            <Ikon>
              <path d="M12 5v14M5 12h14" />
            </Ikon>
            Daftar
          </Link>
        </li>
        <li className="flex flex-1">
          <a href="#tanya" className={item}>
            <Ikon>
              <circle cx="12" cy="12" r="8.5" />
              <path d="M9.6 9.5a2.5 2.5 0 1 1 3.6 2.2c-.8.4-1.2 1-1.2 1.8M12 16.8h.01" />
            </Ikon>
            Tanya
          </a>
        </li>
        <li className="flex flex-1">
          <a href="#kontak" className={item}>
            <Ikon>
              <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" />
              <circle cx="12" cy="10" r="2.3" />
            </Ikon>
            Kontak
          </a>
        </li>
      </ul>
    </nav>
  );
}
