import Image from "next/image";
import Link from "next/link";
import { KisanBhavWorkspace } from "@/components/KisanBhavWorkspace";
import { loadMandiDataFromCsv } from "@/lib/csv-loader";

export default function Home() {
  const initialRows = loadMandiDataFromCsv();

  return (
    <div className="flex min-h-[calc(100vh-72px)] flex-col">
      <div className="flex-1">
        <KisanBhavWorkspace initialRows={initialRows} />
      </div>

      {/* Publicly Rendered Bilingual Footer for Users & Google OAuth Verification */}
      <footer className="border-t border-stone-200 bg-[#EFE8DB] text-slate-800">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-5 text-center text-xs sm:flex-row sm:px-6 sm:text-left sm:text-sm lg:px-8">
          <div className="flex items-center gap-2.5">
            <Image
              src="/images/kisanbhav-logo.png"
              alt="KisanBhav logo"
              width={28}
              height={28}
              className="h-7 w-7 shrink-0 rounded-full border border-stone-300 object-cover shadow-2xs"
            />
            <p className="font-semibold text-[#111827]">
              <strong>KisanBhav • ಕಿಸಾನ್‌ಭಾವ್</strong> — AGMARKNET Net-Profit
              Mandi Advisory
            </p>
          </div>

          <nav
            aria-label="Legal links"
            className="flex flex-wrap items-center justify-center gap-4 font-bold text-stone-700"
          >
            <Link
              href="/privacy"
              className="transition-colors hover:text-amber-700 hover:underline"
            >
              Privacy Policy • ಗೌಪ್ಯತಾ ನೀತಿ
            </Link>
            <span aria-hidden="true" className="text-stone-400">
              |
            </span>
            <Link
              href="/terms"
              className="transition-colors hover:text-amber-700 hover:underline"
            >
              Terms of Service • ಸೇವಾ ನಿಯಮಗಳು
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
