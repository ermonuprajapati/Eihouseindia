import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import {
  Award,
  ExternalLink,
  LayoutDashboard,
  Mail,
  ShieldCheck,
  Terminal,
} from 'lucide-react';

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
    },
  },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div data-admin-workspace="true" className="min-h-screen flex flex-col bg-[#F5F7FA] text-slate-900">
      {/* Suppress legacy public SiteHeader/SiteFooter if rendered by unedited child admin pages */}
      <style>{`
        [data-admin-workspace="true"] > div > header,
        [data-admin-workspace="true"] > div > footer {
          display: none !important;
        }
      `}</style>

      {/* EI HOUSE Executive Command Topbar */}
      <nav
        aria-label="EI HOUSE Executive Command Center"
        className="sticky top-0 z-40 h-12 w-full bg-[#090E1A] text-slate-100 border-b border-slate-800/90 px-4 sm:px-6 flex items-center justify-between gap-4 shadow-sm"
      >
        <div className="flex items-center gap-4 min-w-0">
          <Link
            href="/admin"
            className="flex items-center gap-2 shrink-0 group focus:outline-none"
          >
            <span className="h-6 w-6 rounded-md bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-inner ring-1 ring-white/15">
              <Terminal className="h-3.5 w-3.5 text-white" />
            </span>
            <span className="font-mono text-[11px] font-bold tracking-[0.14em] text-white group-hover:text-blue-300 transition-colors">
              EI HOUSE <span className="text-slate-500">{'//'}</span> COMMAND CENTER
            </span>
          </Link>

          <span className="hidden md:inline-block h-4 w-px bg-slate-800" />

          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/80 transition-colors whitespace-nowrap"
            >
              <LayoutDashboard className="h-3.5 w-3.5 text-slate-400" />
              Overview
            </Link>
            <Link
              href="/admin/mail"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/80 transition-colors whitespace-nowrap"
            >
              <Mail className="h-3.5 w-3.5 text-blue-400" />
              Mail Suite
            </Link>
            <Link
              href="/admin/credentials"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/80 transition-colors whitespace-nowrap"
            >
              <Award className="h-3.5 w-3.5 text-amber-400" />
              Credentials
            </Link>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-[11px] font-semibold text-emerald-300">
            <span className="relative flex h-1.5 w-1.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-400" />
            </span>
            <ShieldCheck className="h-3 w-3 text-emerald-400" />
            <span>Security &amp; Webhook Active</span>
          </div>

          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium text-slate-300 hover:text-white bg-slate-800/70 hover:bg-slate-700/80 border border-slate-700/80 transition-colors whitespace-nowrap"
          >
            <span>View Live Site</span>
            <ExternalLink className="h-3 w-3 text-slate-400" />
          </Link>
        </div>
      </nav>

      <div className="flex-1 flex flex-col min-h-0">{children}</div>
    </div>
  );
}
