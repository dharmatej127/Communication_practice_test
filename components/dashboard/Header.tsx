'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LogOut, Mic, Settings } from 'lucide-react';
import { Student } from '@/types';
import { logoutCurrentStudent } from '@/lib/storage/local';

interface HeaderProps {
  student: Student | null;
}

export default function Header({ student }: HeaderProps) {
  const router = useRouter();

  const handleSwitchStudent = () => {
    logoutCurrentStudent();
    router.push('/');
  };

  return (
    <header className="bg-white/90 backdrop-blur-md border-b border-slate-200 sticky top-0 z-30">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link href="/dashboard" className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs">
            <Mic className="w-4 h-4" />
          </div>
          <div className="truncate">
            <span className="font-bold text-slate-900 text-sm sm:text-base block truncate">
              Communication Skills Assessment
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-blue-600 hover:bg-slate-100 transition-colors"
            title="Admin Dashboard"
          >
            <Settings className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Admin</span>
          </Link>

          {student && (
            <>
              <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
                <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold text-xs flex items-center justify-center">
                  {student.initials}
                </div>
                <span className="text-sm font-semibold text-slate-800 hidden sm:inline max-w-[140px] truncate">
                  {student.name}
                </span>
              </div>

              <button
                type="button"
                onClick={handleSwitchStudent}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-red-50 hover:text-red-600 hover:border-red-200 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
                title="Logout / Switch Student"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout</span>
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
