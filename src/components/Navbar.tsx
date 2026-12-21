import React from 'react';
import type { User } from 'firebase/auth';
import {
  Stethoscope,
  PlusCircle,
  RefreshCw,
  Settings2,
  AlertTriangle,
  LogOut,
} from 'lucide-react';

interface NavbarProps {
  onOpenNewRecord: () => void;
  onOpenGasConfig: () => void;
  onRefresh: () => void;
  isLoading: boolean;
  alertCount: number;
  user: User;
  onSignOut: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenNewRecord,
  onOpenGasConfig,
  onRefresh,
  isLoading,
  alertCount,
  user,
  onSignOut,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-2">
          {/* Logo & System Title */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center text-white shadow-sm ring-2 ring-blue-500/20 shrink-0">
              <Stethoscope className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-semibold text-slate-900 tracking-tight truncate">
                  ระบบบันทึกรับ-ส่งเครื่องมือแพทย์
                </h1>
              </div>
              <p className="text-xs text-slate-500 hidden sm:block truncate">
                กลุ่มงานวิศวกรรมการแพทย์ &bull; ศูนย์เครื่องมือแพทย์
              </p>
            </div>
          </div>

          {/* Right Action Controls */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Overdue alert indicator button */}
            {alertCount > 0 && (
              <button
                type="button"
                onClick={onRefresh}
                className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 hover:bg-rose-100 transition-colors cursor-pointer"
                title={`มีเครื่องค้างเกิน 30 วัน ${alertCount} รายการ`}
              >
                <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                <span>ค้างส่งคืน {alertCount} เครื่อง</span>
              </button>
            )}

            {/* Refresh button */}
            <button
              id="btn-refresh"
              type="button"
              onClick={onRefresh}
              disabled={isLoading}
              aria-label="รีเฟรชข้อมูล"
              className="inline-flex items-center justify-center p-2 rounded-lg text-slate-600 hover:text-blue-600 hover:bg-slate-100 active:bg-slate-200 transition-colors border border-slate-200 cursor-pointer disabled:opacity-50"
              title="ดึงข้อมูลใหม่"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-blue-600' : ''}`} />
            </button>

            {/* Settings button */}
            <button
              id="btn-gas-config"
              type="button"
              onClick={onOpenGasConfig}
              aria-label="ตั้งค่าและเครื่องมือ"
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition-colors cursor-pointer"
              title="ตั้งค่าฐานข้อมูลและเครื่องมือเสริม"
            >
              <Settings2 className="w-4 h-4 text-slate-500" />
              <span className="hidden lg:inline">ตั้งค่า</span>
            </button>

            {/* New Record CTA */}
            <button
              id="btn-new-record"
              type="button"
              onClick={onOpenNewRecord}
              className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 transition-all shadow-xs shadow-blue-500/20 cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>บันทึกรายการ</span>
            </button>

            {/* Signed-in User & Sign Out */}
            <div className="flex items-center gap-2 pl-2 ml-0.5 border-l border-slate-200">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || user.email || 'ผู้ใช้งาน'}
                  className="w-7 h-7 rounded-full border border-slate-200 object-cover hidden sm:block"
                />
              ) : (
                <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 text-xs font-semibold hidden sm:flex items-center justify-center">
                  {(user.displayName || user.email || 'U').charAt(0).toUpperCase()}
                </div>
              )}
              <button
                id="btn-sign-out"
                type="button"
                onClick={onSignOut}
                aria-label="ออกจากระบบ"
                title={`ออกจากระบบ (${user.email || 'ผู้ใช้งาน'})`}
                className="inline-flex items-center justify-center p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors border border-slate-200 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
