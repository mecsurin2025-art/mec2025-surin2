import React from 'react';
import {
  FileText,
  Clock,
  AlertOctagon,
  CheckCircle2,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react';
import { DashboardData, FilterStatus } from '../types';

interface DashboardStatsProps {
  stats: DashboardData;
  activeFilter: FilterStatus;
  onSelectFilter: (filter: FilterStatus) => void;
}

export const DashboardStats: React.FC<DashboardStatsProps> = ({
  stats,
  activeFilter,
  onSelectFilter,
}) => {
  return (
    <div className="space-y-4">
      {/* High-priority Overdue Alert Banner */}
      {stats.alertCount > 0 && (
        <div
          id="alert-banner-overdue"
          className="rounded-xl border border-rose-200 bg-gradient-to-r from-rose-50 via-rose-50/70 to-amber-50 p-4 shadow-xs"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-rose-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-rose-900 flex items-center gap-2">
                  <span>แจ้งเตือนเครื่องมือแพทย์ค้างรับซ่อมนานเกิน 30 วัน</span>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-rose-600 text-white">
                    {stats.alertCount} เครื่อง
                  </span>
                </h4>
                <p className="text-xs text-rose-700 mt-0.5">
                  มีรายการรับเข้าเครื่องที่ส่งซ่อมหรือค้างในระบบนานกว่า 30 วัน กรุณาตรวจสอบและเร่งรัดการส่งมอบกับทางบริษัทคู่สัญญา
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onSelectFilter('alert')}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium text-white bg-rose-600 hover:bg-rose-700 active:bg-rose-800 transition-colors shrink-0 shadow-xs"
            >
              <span>ดูเฉพาะรายการค้างเกิน 30 วัน</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Total Records */}
        <div
          id="card-stat-total"
          onClick={() => onSelectFilter('all')}
          className={`p-4 rounded-xl border transition-all cursor-pointer ${
            activeFilter === 'all'
              ? 'bg-blue-50/80 border-blue-500 ring-2 ring-blue-500/20 shadow-xs'
              : 'bg-white border-slate-200 hover:border-slate-300 hover:shadow-xs'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">บันทึกทั้งหมด</span>
            <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600">
              <FileText className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900">{stats.total}</span>
            <span className="text-xs text-slate-500">รายการ</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">ประวัติรับเข้า-ส่งออกทั้งหมด</p>
        </div>

        {/* In Repair / In-Progress */}
        <div
          id="card-stat-received"
          onClick={() => onSelectFilter('received')}
          className={`p-4 rounded-xl border transition-all cursor-pointer ${
            activeFilter === 'received'
              ? 'bg-emerald-50/80 border-emerald-500 ring-2 ring-emerald-500/20 shadow-xs'
              : 'bg-white border-slate-200 hover:border-slate-300 hover:shadow-xs'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-emerald-700">รับเข้าเครื่อง / อยู่ระหว่างซ่อม</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-emerald-800">{stats.inProgressCount ?? 0}</span>
            <span className="text-xs text-emerald-600">เครื่อง</span>
          </div>
          <p className="text-[11px] text-emerald-600/80 mt-1">รอซ่อม / กำลังดำเนินการ</p>
        </div>

        {/* Overdue Alert (>= 30 days) */}
        <div
          id="card-stat-alert"
          onClick={() => onSelectFilter('alert')}
          className={`p-4 rounded-xl border transition-all cursor-pointer ${
            activeFilter === 'alert'
              ? 'bg-rose-50/90 border-rose-500 ring-2 ring-rose-500/20 shadow-xs'
              : stats.alertCount > 0
              ? 'bg-rose-50/40 border-rose-200 hover:border-rose-300 hover:shadow-xs'
              : 'bg-white border-slate-200 hover:border-slate-300 hover:shadow-xs'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-rose-700">ค้างรับเกิน 30 วัน</span>
            <div className="w-8 h-8 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center">
              <AlertOctagon className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-rose-700">{stats.alertCount}</span>
            <span className="text-xs text-rose-600">เครื่อง</span>
            {stats.alertCount > 0 && (
              <span className="ml-auto inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800 animate-pulse">
                แจ้งเตือน
              </span>
            )}
          </div>
          <p className="text-[11px] text-rose-600/80 mt-1">เกณฑ์เฝ้าระวังพิเศษ</p>
        </div>

        {/* Dispatched / Completed */}
        <div
          id="card-stat-dispatched"
          onClick={() => onSelectFilter('dispatched')}
          className={`p-4 rounded-xl border transition-all cursor-pointer ${
            activeFilter === 'dispatched'
              ? 'bg-sky-50/80 border-sky-500 ring-2 ring-sky-500/20 shadow-xs'
              : 'bg-white border-slate-200 hover:border-slate-300 hover:shadow-xs'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-sky-700">ส่งออก / คืนเครื่องแล้ว</span>
            <div className="w-8 h-8 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-sky-800">{stats.completedCount ?? 0}</span>
            <span className="text-xs text-sky-600">รายการ</span>
          </div>
          <p className="text-[11px] text-sky-600/80 mt-1">ส่งมอบหน่วยงานเรียบร้อย</p>
        </div>
      </div>
    </div>
  );
};
