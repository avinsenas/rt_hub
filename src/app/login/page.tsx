import { redirect } from "next/navigation";
import {
  Building2,
  FileText,
  Megaphone,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";
import { getSession } from "@/lib/auth";
import { LoginForm } from "@/components/LoginForm";

const HIGHLIGHTS = [
  {
    icon: Users,
    title: "Data Warga & KK",
    desc: "Pendataan kepala keluarga dan status domisili yang rapi.",
  },
  {
    icon: Wallet,
    title: "Transparansi Kas RT",
    desc: "Catatan iuran bulanan, pemasukan, dan pengeluaran lingkungan.",
  },
  {
    icon: FileText,
    title: "Surat Pengantar",
    desc: "Pengajuan surat domisili & pengantar warga lebih cepat.",
  },
  {
    icon: Megaphone,
    title: "Info & Aduan Warga",
    desc: "Pengumuman kerja bakti, jadwal ronda, dan laporan fasilitas.",
  },
];

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string }>;
}) {
  const session = await getSession();
  if (session) {
    redirect("/dashboard");
  }
  const params = await searchParams;
  const idleExpired = params.reason === "idle";

  return (
    <main className="grid min-h-screen grid-cols-1 bg-white lg:grid-cols-12">
      {/* Left Brand Panel */}
      <section className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-emerald-900 via-emerald-800 to-teal-900 p-10 text-white lg:col-span-6 lg:flex xl:col-span-5 xl:p-12">
        {/* Subtle decorative pattern */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-15"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.6) 1px, transparent 0)",
            backgroundSize: "24px 24px",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-emerald-400/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-teal-300/20 blur-3xl"
        />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25 backdrop-blur-xs">
            <Building2 className="h-6 w-6 text-emerald-200" />
          </div>
          <div>
            <p className="text-lg font-bold tracking-tight">RT HUB</p>
            <p className="text-xs text-emerald-200/90">
              Sistem Pengelolaan Lingkungan RT
            </p>
          </div>
        </div>

        <div className="relative z-10 my-auto py-10">
          <h2 className="text-3xl font-bold leading-tight tracking-tight text-white xl:text-4xl">
            Lingkungan tertib, transparan, dan guyub dalam satu portal.
          </h2>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-emerald-100/90">
            Kelola administrasi warga, kas lingkungan, surat pengantar, hingga
            agenda RT dengan mudah bagi pengurus maupun warga.
          </p>

          <div className="mt-8 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-xs"
                >
                  <Icon className="h-5 w-5 text-emerald-200" />
                  <h3 className="mt-2.5 text-sm font-semibold text-white">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-emerald-100/80">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-2 text-xs text-emerald-200/90">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span>Akses terlindungi khusus warga & pengurus</span>
        </div>
      </section>

      {/* Right Form Panel */}
      <section className="flex flex-col justify-between px-6 py-8 sm:px-12 lg:col-span-6 lg:px-16 xl:col-span-7">
        {/* Mobile header */}
        <div className="flex items-center gap-2.5 lg:hidden">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-base font-bold text-slate-900">RT Connect</p>
            <p className="text-xs text-slate-500">Pengelolaan Lingkungan RT</p>
          </div>
        </div>

        <div className="my-auto flex w-full justify-center py-8">
          <LoginForm idleExpired={idleExpired} />
        </div>

        <footer className="text-center text-xs text-slate-400 lg:text-left">
          © {new Date().getFullYear()} RT HUB · Portal Administrasi
          Lingkungan RT
        </footer>
      </section>
    </main>
  );
}
