import React from 'react';
import {
  X,
  Printer,
  Calendar,
  Building2,
  Stethoscope,
  Phone,
  AlertTriangle,
  CheckCircle2,
  FileText,
  Clock,
  ShieldCheck,
  Edit3,
  Trash2,
} from 'lucide-react';
import { MedicalRecord } from '../types';
import { formatThaiDateDisplay } from '../utils/dateUtils';

interface RecordDetailModalProps {
  record: MedicalRecord | null;
  onClose: () => void;
  onEditRecord?: (record: MedicalRecord) => void;
  onDeleteRecord?: (record: MedicalRecord) => void;
}

export const RecordDetailModal: React.FC<RecordDetailModalProps> = ({
  record,
  onClose,
  onEditRecord,
  onDeleteRecord,
}) => {
  if (!record) return null;

  const isOverdue = record.actionType === 'รับเข้าเครื่อง' && (record.days ?? 0) >= 30;

  const handlePrintSlip = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-6">
        {/* Top Header - Not in print */}
        <div className="flex items-center justify-between px-6 py-3.5 border-b border-slate-200 bg-slate-50 print:hidden">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-blue-600" />
            <span className="text-xs font-semibold text-slate-700">
              รายละเอียดเอกสาร / ใบส่งมอบ-รับซ่อม
            </span>
          </div>
          <div className="flex items-center gap-2">
            {onEditRecord && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEditRecord(record);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-amber-700 bg-amber-50 border border-amber-200 hover:bg-amber-100 transition-colors shadow-2xs"
                title="แก้ไขข้อมูลรายการนี้"
              >
                <Edit3 className="w-3.5 h-3.5 text-amber-600" />
                <span>แก้ไขข้อมูล</span>
              </button>
            )}
            {onDeleteRecord && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onDeleteRecord(record);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 hover:bg-rose-100 transition-colors shadow-2xs"
                title="ลบรายการนี้ออกจากระบบทันที"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                <span>ลบรายการ</span>
              </button>
            )}
            <button
              type="button"
              onClick={handlePrintSlip}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 transition-colors shadow-2xs"
            >
              <Printer className="w-3.5 h-3.5 text-slate-500" />
              <span>พิมพ์ (Print)</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Voucher Area */}
        <div id="printable-record-slip" className="p-6 sm:p-8 space-y-6 bg-white">
          {/* Official Document Header */}
          <div className="border-b-2 border-slate-900 pb-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-blue-700 text-white flex items-center justify-center shrink-0">
                  <Stethoscope className="w-7 h-7" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    ใบส่งมอบ - รับซ่อมเครื่องมือแพทย์
                  </h2>
                  <p className="text-xs text-slate-500">
                    กลุ่มงานวิศวกรรมการแพทย์ / ศูนย์เครื่องมือแพทย์
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Medical Equipment Handover & Maintenance Work Order
                  </p>
                </div>
              </div>

              <div className="text-right">
                <div className="inline-block bg-slate-100 px-3 py-1 rounded-md border border-slate-200">
                  <span className="text-[10px] uppercase font-semibold text-slate-500 block">
                    เลขที่เอกสาร
                  </span>
                  <span className="text-sm font-mono font-bold text-slate-900">
                    {record.repairNo || `REP-${record.id}`}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-1 flex items-center justify-end gap-1">
                  <Calendar className="w-3 h-3 text-slate-400" />
                  <span>{formatThaiDateDisplay(record.date)}</span>
                </p>
              </div>
            </div>

            {/* Status Strip */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-slate-50 border border-slate-200">
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-600">สถานะรายการ:</span>
                {isOverdue ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-300">
                    <AlertTriangle className="w-3 h-3 text-rose-600" />
                    <span>{record.statusText}</span>
                  </span>
                ) : record.actionType === 'รับเข้าเครื่อง' ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
                    <Clock className="w-3 h-3 text-emerald-600" />
                    <span>{record.statusText}</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sky-100 text-sky-800 border border-sky-200">
                    <CheckCircle2 className="w-3 h-3 text-sky-600" />
                    <span>{record.statusText}</span>
                  </span>
                )}
              </div>

              <div className="text-xs text-slate-500">
                ลำดับรายการ: <span className="font-mono font-semibold">#{record.id}</span>
              </div>
            </div>
          </div>

          {/* Equipment Details Grid */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-blue-600" />
              <span>ข้อมูลเครื่องมือแพทย์ (Equipment Specification)</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                <span className="text-slate-400 block text-[11px]">ชื่อเครื่องมือแพทย์</span>
                <span className="font-semibold text-slate-900 text-sm block mt-0.5">
                  {record.deviceName}
                </span>
              </div>

              <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                <span className="text-slate-400 block text-[11px]">หมายเลขครุภัณฑ์ (Asset ID)</span>
                <span className="font-mono font-bold text-slate-800 text-sm block mt-0.5">
                  {record.equipmentId}
                </span>
              </div>

              <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                <span className="text-slate-400 block text-[11px]">หน่วยงานผู้ส่ง</span>
                <span className="font-medium text-slate-800 flex items-center gap-1 mt-0.5">
                  <Building2 className="w-3.5 h-3.5 text-slate-400" />
                  <span>{record.location}</span>
                </span>
              </div>

              <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                <span className="text-slate-400 block text-[11px]">ยี่ห้อ / รุ่น</span>
                <span className="font-medium text-slate-800 block mt-0.5">
                  {record.brand} {record.model !== '-' ? ` / รุ่น ${record.model}` : ''}
                </span>
              </div>
            </div>

            {/* Symptom / Description */}
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-100 text-xs">
              <span className="text-slate-400 block text-[11px] font-medium">
                อาการเสีย / สาเหตุการส่งมอบงาน
              </span>
              <p className="text-slate-800 mt-1 leading-relaxed">
                {record.symptom || 'ไม่มีการระบุอาการเสีย'}
              </p>
            </div>

            {/* Company contractor */}
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div>
                <span className="text-slate-400 block text-[11px]">บริษัทคู่สัญญา / ผู้ให้บริการ</span>
                <span className="font-semibold text-slate-900">{record.company}</span>
              </div>
              {record.phone && record.phone !== '-' && (
                <div className="flex items-center gap-1.5 text-slate-600">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  <span className="font-mono">{record.phone}</span>
                </div>
              )}
            </div>
          </div>

          {/* Signatures Area */}
          <div className="pt-2 border-t border-slate-200">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-3">
              ลายมือชื่อผู้ส่งมอบและผู้รับมอบ (Signatures)
            </h4>

            <div className="grid grid-cols-2 gap-4 sm:gap-6">
              {/* Sender Signature */}
              <div className="border border-slate-200 rounded-xl p-3 bg-slate-50/50 flex flex-col items-center text-center">
                <span className="text-xs font-medium text-slate-700 mb-1">
                  ลายเซ็นผู้ส่งเครื่อง
                </span>
                <div className="w-full h-24 bg-white border border-slate-200 rounded-lg flex items-center justify-center overflow-hidden">
                  {record.senderSign ? (
                    <img
                      src={record.senderSign}
                      alt="ลายเซ็นผู้ส่ง"
                      className="max-h-full max-w-full object-contain p-1"
                    />
                  ) : (
                    <span className="text-xs text-slate-300 italic">ไม่มีลายเซ็น</span>
                  )}
                </div>
                <div className="mt-2 text-[11px] text-slate-500 border-t border-slate-200/80 pt-1 w-full">
                  ( เจ้าหน้าที่หน่วยงาน {record.location} )
                </div>
              </div>

              {/* Receiver Signature */}
              <div className="border border-slate-200 rounded-xl p-3 bg-slate-50/50 flex flex-col items-center text-center">
                <span className="text-xs font-medium text-slate-700 mb-1">
                  ลายเซ็นผู้รับเครื่อง
                </span>
                <div className="w-full h-24 bg-white border border-slate-200 rounded-lg flex items-center justify-center overflow-hidden">
                  {record.receiverSign ? (
                    <img
                      src={record.receiverSign}
                      alt="ลายเซ็นผู้รับ"
                      className="max-h-full max-w-full object-contain p-1"
                    />
                  ) : (
                    <span className="text-xs text-slate-300 italic">ไม่มีลายเซ็น</span>
                  )}
                </div>
                <div className="mt-2 text-[11px] text-slate-500 border-t border-slate-200/80 pt-1 w-full">
                  ( ผู้รับมอบ / ช่างเครื่องมือแพทย์ )
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Bottom Actions */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2 print:hidden">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors"
          >
            ปิดหน้าต่าง
          </button>
          <button
            type="button"
            onClick={handlePrintSlip}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-all"
          >
            <Printer className="w-4 h-4" />
            <span>พิมพ์เอกสารนี้</span>
          </button>
        </div>
      </div>
    </div>
  );
};
