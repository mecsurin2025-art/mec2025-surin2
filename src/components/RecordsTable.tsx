import React, { useState, useMemo } from 'react';
import {
  Search,
  Download,
  Printer,
  FileText,
  Building2,
  Calendar,
  Eye,
  AlertTriangle,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Filter,
  X,
  Edit3,
  Trash2,
} from 'lucide-react';
import { MedicalRecord, FilterStatus } from '../types';
import { formatThaiDateDisplay } from '../utils/dateUtils';

interface RecordsTableProps {
  records: MedicalRecord[];
  activeFilter: FilterStatus;
  onSelectFilter: (filter: FilterStatus) => void;
  onViewRecord: (record: MedicalRecord) => void;
  onEditRecord: (record: MedicalRecord) => void;
  onDeleteRecord: (record: MedicalRecord) => void;
  alertCount: number;
}

export const RecordsTable: React.FC<RecordsTableProps> = ({
  records,
  activeFilter,
  onSelectFilter,
  onViewRecord,
  onEditRecord,
  onDeleteRecord,
  alertCount,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLocation, setSelectedLocation] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 8;

  // Extract unique locations for filter
  const locations = useMemo(() => {
    const set = new Set<string>();
    records.forEach((r) => {
      if (r.location && r.location !== '-') set.add(r.location);
    });
    return Array.from(set).sort();
  }, [records]);

  // Filtered records
  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      // 1. Status Filter
      if (activeFilter === 'alert') {
        if (r.actionType !== 'รับเข้าเครื่อง' || (r.days ?? 0) < 30) {
          return false;
        }
      } else if (activeFilter === 'received') {
        if (r.actionType !== 'รับเข้าเครื่อง') {
          return false;
        }
      } else if (activeFilter === 'dispatched') {
        if (r.actionType !== 'ส่งออกเครื่อง') {
          return false;
        }
      }

      // 2. Location filter
      if (selectedLocation !== 'all' && r.location !== selectedLocation) {
        return false;
      }

      // 3. Search query filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const match =
          r.deviceName?.toLowerCase().includes(q) ||
          r.equipmentId?.toLowerCase().includes(q) ||
          r.repairNo?.toLowerCase().includes(q) ||
          r.location?.toLowerCase().includes(q) ||
          r.brand?.toLowerCase().includes(q) ||
          r.model?.toLowerCase().includes(q) ||
          r.company?.toLowerCase().includes(q) ||
          r.symptom?.toLowerCase().includes(q);

        if (!match) return false;
      }

      return true;
    });
  }, [records, activeFilter, selectedLocation, searchQuery]);

  // Pagination
  const totalPages = Math.ceil(filteredRecords.length / pageSize) || 1;
  const paginatedRecords = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredRecords.slice(start, start + pageSize);
  }, [filteredRecords, currentPage]);

  // Reset page on search or filter change
  const handleSearchChange = (val: string) => {
    setSearchQuery(val);
    setCurrentPage(1);
  };

  const handleFilterChange = (filter: FilterStatus) => {
    onSelectFilter(filter);
    setCurrentPage(1);
  };

  // Export CSV matching Google Sheet columns
  const handleExportCSV = () => {
    const headers = [
      'ลำดับ',
      'วันที่',
      'รับเข้า-ออก',
      'เลขที่ใบซ่อม',
      'หน่วยงาน',
      'ชื่อเครื่อง',
      'ครุภัณฑ์',
      'ยี่ห้อ',
      'รุ่น',
      'อาการ',
      'ลายเซ็นผู้ส่ง',
      'ลายเซ็นผู้รับ',
      'บริษัท',
      'เบอร์โทร',
    ];

    const rows = filteredRecords.map((r) => [
      r.id,
      r.date,
      r.actionType,
      `"${(r.repairNo || '').replace(/"/g, '""')}"`,
      `"${(r.location || '').replace(/"/g, '""')}"`,
      `"${(r.deviceName || '').replace(/"/g, '""')}"`,
      `"${(r.equipmentId || '').replace(/"/g, '""')}"`,
      `"${(r.brand || '').replace(/"/g, '""')}"`,
      `"${(r.model || '').replace(/"/g, '""')}"`,
      `"${(r.symptom || '').replace(/"/g, '""')}"`,
      r.senderSign ? 'มีลายเซ็น' : 'ไม่มี',
      r.receiverSign ? 'มีลายเซ็น' : 'ไม่มี',
      `"${(r.company || '').replace(/"/g, '""')}"`,
      `"${(r.phone || '').replace(/"/g, '""')}"`,
    ]);

    const csvContent =
      '\uFEFF' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Medical_Equipment_Records_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrintTable = () => {
    window.print();
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
      {/* Controls Bar */}
      <div className="p-4 sm:p-5 border-b border-slate-200 bg-slate-50/50 space-y-3">
        {/* Top Controls: Search, Location Filter, Export */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Search Box */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              id="input-search-records"
              type="text"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="ค้นหาชื่อเครื่อง, เลขครุภัณฑ์, ใบซ่อม, บริษัท, หน่วยงาน..."
              className="w-full pl-9 pr-8 py-2 bg-white border border-slate-200 rounded-lg text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => handleSearchChange('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Department Filter & Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Location dropdown */}
            <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700">
              <Building2 className="w-3.5 h-3.5 text-slate-400" />
              <select
                id="select-filter-location"
                value={selectedLocation}
                onChange={(e) => {
                  setSelectedLocation(e.target.value);
                  setCurrentPage(1);
                }}
                className="bg-transparent border-none text-xs focus:ring-0 text-slate-700 outline-none cursor-pointer"
              >
                <option value="all">ทุกหน่วยงาน ({locations.length})</option>
                {locations.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>

            {/* Export CSV */}
            <button
              id="btn-export-csv"
              type="button"
              onClick={handleExportCSV}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition-colors shadow-2xs"
              title="ส่งออกไฟล์ CSV สำหรับเปิดใน Excel หรือ Google Sheets"
            >
              <Download className="w-3.5 h-3.5 text-emerald-600" />
              <span>ส่งออก CSV</span>
            </button>

            {/* Print list */}
            <button
              id="btn-print-list"
              type="button"
              onClick={handlePrintTable}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition-colors shadow-2xs"
              title="พิมพ์ตารางรายการ"
            >
              <Printer className="w-3.5 h-3.5 text-slate-500" />
              <span className="hidden sm:inline">พิมพ์รายการ</span>
            </button>
          </div>
        </div>

        {/* Tab Filters */}
        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-200/60">
          <button
            type="button"
            onClick={() => handleFilterChange('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              activeFilter === 'all'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            ทั้งหมด ({records.length})
          </button>

          <button
            type="button"
            onClick={() => handleFilterChange('alert')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
              activeFilter === 'alert'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'bg-white text-rose-700 hover:bg-rose-50 border border-rose-200'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>ค้างเกิน 30 วัน</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                activeFilter === 'alert' ? 'bg-white/20 text-white' : 'bg-rose-100 text-rose-800'
              }`}
            >
              {alertCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleFilterChange('received')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              activeFilter === 'received'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-white text-emerald-700 hover:bg-emerald-50 border border-slate-200'
            }`}
          >
            รับเข้าเครื่อง / อยู่ระหว่างซ่อม (
            {records.filter((r) => r.actionType === 'รับเข้าเครื่อง').length}
            )
          </button>

          <button
            type="button"
            onClick={() => handleFilterChange('dispatched')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              activeFilter === 'dispatched'
                ? 'bg-sky-600 text-white shadow-xs'
                : 'bg-white text-sky-700 hover:bg-sky-50 border border-slate-200'
            }`}
          >
            ส่งออกเครื่อง / ส่งคืน (
            {records.filter((r) => r.actionType === 'ส่งออกเครื่อง').length}
            )
          </button>

          {(searchQuery || selectedLocation !== 'all' || activeFilter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedLocation('all');
                onSelectFilter('all');
                setCurrentPage(1);
              }}
              className="ml-auto text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1 px-2 py-1 rounded hover:bg-slate-200/60"
            >
              <X className="w-3.5 h-3.5" />
              <span>ล้างตัวกรอง</span>
            </button>
          )}
        </div>
      </div>

      {/* Table Content */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs sm:text-sm border-collapse">
          <thead>
            <tr className="bg-slate-100/75 border-b border-slate-200 text-slate-600 font-medium">
              <th className="py-3 px-3 sm:px-4 w-12 text-center">ลำดับ</th>
              <th className="py-3 px-3 sm:px-4 w-36">วันที่บันทึก</th>
              <th className="py-3 px-3 sm:px-4 w-32">สถานะ</th>
              <th className="py-3 px-3 sm:px-4 w-28">เลขที่ใบซ่อม</th>
              <th className="py-3 px-3 sm:px-4">เครื่องมือแพทย์ / ครุภัณฑ์</th>
              <th className="py-3 px-3 sm:px-4 w-36">หน่วยงาน</th>
              <th className="py-3 px-3 sm:px-4 w-36">บริษัท / ช่าง</th>
              <th className="py-3 px-3 sm:px-4 w-24 text-center">ลายเซ็น</th>
              <th className="py-3 px-3 sm:px-4 w-48 text-center">จัดการ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {paginatedRecords.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-12 text-center text-slate-400">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <FileText className="w-8 h-8 text-slate-300" />
                    <p className="font-medium text-slate-600">ไม่พบรายการที่ตรงกับเงื่อนไข</p>
                    <p className="text-xs text-slate-400">
                      ลองเปลี่ยนคำค้นหาหรือตัวกรอง หรือกด &quot;บันทึกรายการ&quot; เพื่อเพิ่มข้อมูลใหม่
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              paginatedRecords.map((record) => {
                const isOverdue =
                  record.actionType === 'รับเข้าเครื่อง' && (record.days ?? 0) >= 30;

                return (
                  <tr
                    key={record.id}
                    className={`hover:bg-slate-50/80 transition-colors ${
                      isOverdue ? 'bg-rose-50/20' : ''
                    }`}
                  >
                    {/* ID */}
                    <td className="py-3 px-3 sm:px-4 text-center font-mono text-xs text-slate-500 font-medium">
                      #{record.id}
                    </td>

                    {/* Date */}
                    <td className="py-3 px-3 sm:px-4 text-slate-700 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="font-medium text-xs">
                          {formatThaiDateDisplay(record.date)}
                        </span>
                      </div>
                    </td>

                    {/* Status Badge */}
                    <td className="py-3 px-3 sm:px-4 whitespace-nowrap">
                      {isOverdue ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-rose-100 text-rose-800 border border-rose-300 shadow-2xs animate-pulse">
                          <AlertTriangle className="w-3 h-3 text-rose-600 shrink-0" />
                          <span>{record.statusText}</span>
                        </span>
                      ) : record.actionType === 'รับเข้าเครื่อง' ? (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium bg-emerald-100 text-emerald-800 border border-emerald-200">
                          <span>{record.statusText}</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium bg-sky-100 text-sky-800 border border-sky-200">
                          <span>{record.statusText}</span>
                        </span>
                      )}
                    </td>

                    {/* Repair No */}
                    <td className="py-3 px-3 sm:px-4 font-mono font-medium text-xs text-slate-900 whitespace-nowrap">
                      {record.repairNo || '-'}
                    </td>

                    {/* Device & Equipment ID */}
                    <td className="py-3 px-3 sm:px-4">
                      <div className="max-w-xs">
                        <p className="font-semibold text-slate-900 leading-snug line-clamp-2">
                          {record.deviceName}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 mt-0.5 text-xs text-slate-500">
                          <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-[11px] text-slate-700">
                            {record.equipmentId}
                          </span>
                          {(record.brand !== '-' || record.model !== '-') && (
                            <span className="text-[11px] text-slate-500">
                              {record.brand} {record.model !== '-' ? `(${record.model})` : ''}
                            </span>
                          )}
                        </div>
                        {record.symptom && record.symptom !== '-' && (
                          <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5 italic">
                            อาการ: {record.symptom}
                          </p>
                        )}
                      </div>
                    </td>

                    {/* Location / Ward */}
                    <td className="py-3 px-3 sm:px-4 text-slate-700">
                      <span className="inline-flex items-center gap-1 font-medium text-xs text-slate-800">
                        <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{record.location}</span>
                      </span>
                    </td>

                    {/* Company & Phone */}
                    <td className="py-3 px-3 sm:px-4 text-slate-700">
                      <div className="text-xs">
                        <p className="font-medium text-slate-900 truncate max-w-[140px]">
                          {record.company}
                        </p>
                        {record.phone && record.phone !== '-' && (
                          <p className="text-slate-500 text-[11px] font-mono">{record.phone}</p>
                        )}
                      </div>
                    </td>

                    {/* Signatures status */}
                    <td className="py-3 px-3 sm:px-4 text-center">
                      <div className="flex items-center justify-center gap-1">
                        {record.senderSign ? (
                          <div
                            className="w-6 h-6 rounded bg-blue-50 border border-blue-200 flex items-center justify-center text-[10px] font-bold text-blue-700 cursor-pointer hover:bg-blue-100"
                            title="มีลายเซ็นผู้ส่ง"
                            onClick={() => onViewRecord(record)}
                          >
                            ส่ง
                          </div>
                        ) : (
                          <span className="text-slate-300 text-xs">-</span>
                        )}
                        {record.receiverSign ? (
                          <div
                            className="w-6 h-6 rounded bg-emerald-50 border border-emerald-200 flex items-center justify-center text-[10px] font-bold text-emerald-700 cursor-pointer hover:bg-emerald-100"
                            title="มีลายเซ็นผู้รับ"
                            onClick={() => onViewRecord(record)}
                          >
                            รับ
                          </div>
                        ) : (
                          <span className="text-slate-300 text-xs">-</span>
                        )}
                      </div>
                    </td>

                    {/* Actions: View, Edit, Delete */}
                    <td className="py-3 px-3 sm:px-4 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onViewRecord(record)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200/60 transition-colors"
                          title="ดูรายละเอียดใบส่งมอบ/รับซ่อม"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span className="hidden xl:inline">เปิดดู</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditRecord(record)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200/60 transition-colors"
                          title="แก้ไขข้อมูลรายการนี้"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span className="hidden xl:inline">แก้ไข</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteRecord(record)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200/60 transition-colors"
                          title="ลบรายการนี้ออกจากระบบทันที"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span className="hidden xl:inline">ลบ</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination & Footer summary */}
      <div className="p-4 border-t border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600">
        <div>
          แสดง{' '}
          <span className="font-semibold text-slate-800">
            {filteredRecords.length > 0 ? (currentPage - 1) * pageSize + 1 : 0}
          </span>{' '}
          ถึง{' '}
          <span className="font-semibold text-slate-800">
            {Math.min(currentPage * pageSize, filteredRecords.length)}
          </span>{' '}
          จากทั้งหมด{' '}
          <span className="font-semibold text-slate-800">{filteredRecords.length}</span> รายการ
          {filteredRecords.length !== records.length && (
            <span className="text-slate-400"> (กรองจากทั้งหมด {records.length} รายการ)</span>
          )}
        </div>

        {/* Page navigation */}
        <div className="flex items-center gap-1.5 self-center">
          <button
            type="button"
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
            title="หน้าก่อนหน้า"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <span className="px-3 py-1 font-medium text-slate-700">
            หน้า {currentPage} จาก {totalPages}
          </span>

          <button
            type="button"
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            disabled={currentPage >= totalPages}
            className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
            title="หน้าถัดไป"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
