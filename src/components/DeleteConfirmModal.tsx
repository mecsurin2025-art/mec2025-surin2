import React, { useState, useEffect } from 'react';
import { Trash2, AlertTriangle, X, AlertCircle } from 'lucide-react';
import { MedicalRecord } from '../types';
import { deleteMedicalRecordInFirestore } from '../services/firestoreService';

interface DeleteConfirmModalProps {
  record: MedicalRecord | null;
  onClose: () => void;
  onSuccess: (deletedId: number | string) => void;
}

export const DeleteConfirmModal: React.FC<DeleteConfirmModalProps> = ({
  record,
  onClose,
  onSuccess,
}) => {
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    setErrorMessage(null);
  }, [record]);

  if (!record) return null;

  const handleDelete = async () => {
    setErrorMessage(null);
    setIsDeleting(true);
    try {
      if (!record.docId) {
        setErrorMessage('ไม่พบรหัสเอกสารในฐานข้อมูล');
        return;
      }
      const res = await deleteMedicalRecordInFirestore(record.docId);
      if (res.status === 'success') {
        onSuccess(record.docId);
        onClose();
      } else {
        setErrorMessage(res.message || 'ไม่สามารถลบข้อมูลได้');
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'เกิดข้อผิดพลาดในการลบข้อมูล');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-rose-50/50">
          <div className="flex items-center gap-2.5 text-rose-700">
            <div className="w-8 h-8 rounded-full bg-rose-100 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4 text-rose-600" />
            </div>
            <h3 className="font-semibold text-sm sm:text-base text-slate-900">
              ยืนยันการลบข้อมูลทันที
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            aria-label="ปิดหน้าต่าง"
            className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {errorMessage && (
            <div
              role="alert"
              className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700"
            >
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <p className="text-xs sm:text-sm text-slate-600">
            คุณแน่ใจหรือไม่ว่าต้องการ{' '}
            <span className="font-semibold text-rose-600">ลบรายการนี้ออกจากระบบทันที</span>
            ? เมื่อลบแล้วข้อมูลในฐานข้อมูล Firebase Firestore จะถูกลบออกถาวร
          </p>

          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs space-y-1.5">
            <div className="flex justify-between">
              <span className="text-slate-500">ลำดับรายการ:</span>
              <span className="font-mono font-bold text-slate-800">#{record.id}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">เลขที่ใบซ่อม:</span>
              <span className="font-mono font-medium text-slate-800">{record.repairNo || '-'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">ชื่อเครื่องมือแพทย์:</span>
              <span className="font-semibold text-slate-900 text-right truncate max-w-[200px]">
                {record.deviceName}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">หมายเลขครุภัณฑ์:</span>
              <span className="font-mono text-slate-700">{record.equipmentId || '-'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">หน่วยงาน:</span>
              <span className="text-slate-800 font-medium">{record.location || '-'}</span>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2.5 px-5 py-3.5 bg-slate-50 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl transition-colors shadow-2xs"
          >
            ยกเลิก
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={isDeleting}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-rose-600 hover:bg-rose-700 active:bg-rose-800 rounded-xl transition-colors shadow-sm disabled:opacity-50 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{isDeleting ? 'กำลังลบข้อมูล...' : 'ลบข้อมูลทันที'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
