import React, { useState, useEffect } from 'react';
import {
  X,
  Save,
  Trash2,
  Stethoscope,
  Building2,
  Calendar,
  PenTool,
  AlertCircle,
  Clock,
  Sparkles,
} from 'lucide-react';
import { MedicalRecord } from '../types';
import { SignaturePad } from './SignaturePad';
import { updateMedicalRecordInFirestore } from '../services/firestoreService';

interface EditRecordModalProps {
  isOpen: boolean;
  record: MedicalRecord | null;
  onClose: () => void;
  onSuccess: (updatedRecord: MedicalRecord) => void;
  onRequestDelete: (record: MedicalRecord) => void;
}

const COMMON_DEPARTMENTS = [
  'หอผู้ป่วยวิกฤต (ICU)',
  'ห้องฉุกเฉินและอุบัติเหตุ (ER)',
  'ห้องผ่าตัด (OR)',
  'หอผู้ป่วยอายุรกรรม (IPD)',
  'แผนกผู้ป่วยนอก (OPD)',
  'ห้องคลอด (Labor Room)',
  'ศูนย์ไตเทียม (Hemodialysis)',
  'กลุ่มงานเทคนิคการแพทย์ (Lab)',
  'กลุ่มงานรังสีวิทยา (X-Ray)',
  'หอผู้ป่วยเด็ก (Pediatric)',
];

const COMMON_DEVICES = [
  { name: 'เครื่องช่วยหายใจ (Ventilator)', brand: 'Dräger', model: 'Evita V300' },
  { name: 'เครื่องกระตุกหัวใจด้วยไฟฟ้า (Defibrillator)', brand: 'Mindray', model: 'BeneHeart D3' },
  { name: 'เครื่องควบคุมการให้สารละลาย (Infusion Pump)', brand: 'Terumo', model: 'TE-LM700' },
  { name: 'เครื่องควบคุมการให้สารละลายด้วยกระบอกฉีดยา (Syringe Pump)', brand: 'Fresenius Kabi', model: 'Injectomat Agilia' },
  { name: 'เครื่องติดตามสัญญาณชีพ (Patient Monitor)', brand: 'GE Healthcare', model: 'B450' },
  { name: 'เครื่องวัดความดันโลหิตอัตโนมัติชนิดสอดแขน', brand: 'Omron', model: 'HBP-9030' },
  { name: 'เครื่องดูดเสมหะและของเหลวระบบไฟฟ้า (Suction Unit)', brand: 'Atmos', model: 'C 361' },
  { name: 'เครื่องตรวจคลื่นไฟฟ้าหัวใจ (12 Leads EKG)', brand: 'Nihon Kohden', model: 'Cardiofax M' },
];

export const EditRecordModal: React.FC<EditRecordModalProps> = ({
  isOpen,
  record,
  onClose,
  onSuccess,
  onRequestDelete,
}) => {
  const [actionType, setActionType] = useState<'รับเข้าเครื่อง' | 'ส่งออกเครื่อง'>('รับเข้าเครื่อง');
  const [transactionDate, setTransactionDate] = useState<string>('');
  const [repairNo, setRepairNo] = useState<string>('');
  const [location, setLocation] = useState<string>('');
  const [deviceName, setDeviceName] = useState<string>('');
  const [equipmentId, setEquipmentId] = useState<string>('');
  const [brand, setBrand] = useState<string>('');
  const [model, setModel] = useState<string>('');
  const [symptom, setSymptom] = useState<string>('');
  const [companyName, setCompanyName] = useState<string>('');
  const [phoneNum, setPhoneNum] = useState<string>('');
  const [senderSign, setSenderSign] = useState<string>('');
  const [receiverSign, setReceiverSign] = useState<string>('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Sync state when record changes
  useEffect(() => {
    if (record) {
      setActionType(record.actionType === 'ส่งออกเครื่อง' ? 'ส่งออกเครื่อง' : 'รับเข้าเครื่อง');
      setTransactionDate(record.date || '');
      setRepairNo(record.repairNo || '');
      setLocation(record.location === '-' ? '' : record.location);
      setDeviceName(record.deviceName === '-' ? '' : record.deviceName);
      setEquipmentId(record.equipmentId === '-' ? '' : record.equipmentId);
      setBrand(record.brand === '-' ? '' : record.brand);
      setModel(record.model === '-' ? '' : record.model);
      setSymptom(record.symptom === '-' ? '' : record.symptom);
      setCompanyName(record.company === '-' ? '' : record.company);
      setPhoneNum(record.phone === '-' ? '' : record.phone);
      setSenderSign(record.senderSign || '');
      setReceiverSign(record.receiverSign || '');
      setErrorMessage(null);
    }
  }, [record, isOpen]);

  if (!isOpen || !record) return null;

  const handleSelectQuickDevice = (d: { name: string; brand: string; model: string }) => {
    setDeviceName(d.name);
    setBrand(d.brand);
    setModel(d.model);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!deviceName.trim()) {
      setErrorMessage('กรุณาระบุชื่อเครื่องมือแพทย์');
      return;
    }

    if (!location.trim()) {
      setErrorMessage('กรุณาระบุหน่วยงานที่ส่งเครื่อง');
      return;
    }

    setIsSubmitting(true);

    const updatedData: Partial<MedicalRecord> = {
      actionType,
      date: transactionDate,
      repairNo: repairNo.trim(),
      location: location.trim(),
      deviceName: deviceName.trim(),
      equipmentId: equipmentId.trim() || '-',
      brand: brand.trim() || '-',
      model: model.trim() || '-',
      symptom: symptom.trim() || '-',
      company: companyName.trim() || '-',
      phone: phoneNum.trim() || '-',
      senderSign,
      receiverSign,
    };

    try {
      const res = await updateMedicalRecordInFirestore(record, updatedData);
      if (res.status === 'success' && res.record) {
        onSuccess(res.record);
        onClose();
      } else {
        setErrorMessage(res.message || 'ไม่สามารถบันทึกการแก้ไขได้');
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'เกิดข้อผิดพลาดในการแก้ไขข้อมูล');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-3xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-6">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-amber-50/60">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-500 text-white flex items-center justify-center shadow-xs">
              <Save className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900">
                  แก้ไขข้อมูลรายการ #{record.id}
                </h2>
                <span className="px-2 py-0.5 rounded text-[11px] font-mono font-semibold bg-amber-100 text-amber-800 border border-amber-200">
                  {record.repairNo || 'ไม่มีเลขใบซ่อม'}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                แก้ไขรายละเอียดเครื่องมือแพทย์ สถานะ และลายเซ็นรับ-ส่ง
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onRequestDelete(record);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors"
              title="ลบรายการนี้ออกจากระบบทันที"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-600" />
              <span className="hidden sm:inline">ลบรายการนี้ทันที</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              aria-label="ปิดหน้าต่าง"
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
          {errorMessage && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs sm:text-sm text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Section 1: ประเภทและวันที่ */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
            {/* Action Type */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                ประเภทการดำเนินการ <span className="text-rose-500">*</span>
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setActionType('รับเข้าเครื่อง')}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold border text-center transition-all ${
                    actionType === 'รับเข้าเครื่อง'
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  รับเข้าเครื่อง
                </button>
                <button
                  type="button"
                  onClick={() => setActionType('ส่งออกเครื่อง')}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold border text-center transition-all ${
                    actionType === 'ส่งออกเครื่อง'
                      ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  ส่งออกเครื่อง
                </button>
              </div>
            </div>

            {/* Date */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center justify-between">
                <span>วันที่บันทึก</span>
                <span className="text-[11px] font-normal text-slate-400">
                  เช่น 11/09/2026
                </span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={transactionDate}
                  onChange={(e) => setTransactionDate(e.target.value)}
                  placeholder="วว/ดด/ปปปป หรือ DD-MM-YYYY"
                  className="w-full text-xs sm:text-sm pl-9 pr-3 py-2 rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-mono"
                  required
                />
                <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              </div>
            </div>

            {/* Repair No */}
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                เลขที่ใบแจ้งซ่อม / ใบรับส่ง
              </label>
              <input
                type="text"
                value={repairNo}
                onChange={(e) => setRepairNo(e.target.value)}
                placeholder="เช่น REP-69-0012"
                className="w-full text-xs sm:text-sm px-3 py-2 rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>
          </div>

          {/* Section 2: ข้อมูลเครื่องมือแพทย์ */}
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                <Stethoscope className="w-4 h-4 text-blue-600" />
                <span>ข้อมูลเครื่องมือแพทย์</span>
              </h3>
            </div>

            {/* Quick Device Fill Buttons */}
            <div>
              <p className="text-[11px] text-slate-500 mb-1.5 flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-amber-500" />
                <span>เลือกเครื่องมือแพทย์ด่วน:</span>
              </p>
              <div className="flex flex-wrap gap-1.5">
                {COMMON_DEVICES.map((d) => (
                  <button
                    key={d.name}
                    type="button"
                    onClick={() => handleSelectQuickDevice(d)}
                    className="text-[11px] bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-700 px-2 py-1 rounded-md border border-slate-200 transition-colors"
                  >
                    {d.name.split(' (')[0]}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* Device Name */}
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  ชื่อเครื่องมือแพทย์ <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={deviceName}
                  onChange={(e) => setDeviceName(e.target.value)}
                  placeholder="เช่น เครื่องช่วยหายใจ (Ventilator)"
                  className="w-full text-xs sm:text-sm px-3 py-2 rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-medium"
                  required
                />
              </div>

              {/* Equipment ID */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  หมายเลขครุภัณฑ์
                </label>
                <input
                  type="text"
                  value={equipmentId}
                  onChange={(e) => setEquipmentId(e.target.value)}
                  placeholder="เช่น 6515-001-0042/66"
                  className="w-full text-xs sm:text-sm px-3 py-2 rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-mono"
                />
              </div>

              {/* Location / Ward */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  หน่วยงาน / แผนก / วอร์ด <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="เช่น ห้องฉุกเฉินและอุบัติเหตุ (ER)"
                  className="w-full text-xs sm:text-sm px-3 py-2 rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              {/* Brand */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  ยี่ห้อ (Brand)
                </label>
                <input
                  type="text"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="เช่น Dräger, Mindray"
                  className="w-full text-xs sm:text-sm px-3 py-2 rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Model */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  รุ่น (Model)
                </label>
                <input
                  type="text"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder="เช่น Evita V300, BeneHeart D3"
                  className="w-full text-xs sm:text-sm px-3 py-2 rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Symptom */}
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  อาการเสีย / เหตุผลการส่งซ่อม-ตรวจเช็ค
                </label>
                <textarea
                  rows={2}
                  value={symptom}
                  onChange={(e) => setSymptom(e.target.value)}
                  placeholder="ระบุอาการผิดปกติ หรือการบำรุงรักษาเชิงป้องกัน (PM)"
                  className="w-full text-xs sm:text-sm px-3 py-2 rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>

          {/* Section 3: ข้อมูลบริษัท / ผู้รับผิดชอบ */}
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-blue-600" />
                <span>บริษัทคู่สัญญา / ช่างผู้ประสานงาน</span>
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  ชื่อบริษัท / ตัวแทนจำหน่าย
                </label>
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="เช่น บจก. เมดิคอล อินสตรูเมนท์"
                  className="w-full text-xs sm:text-sm px-3 py-2 rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  เบอร์โทรศัพท์ติดต่อ
                </label>
                <input
                  type="text"
                  value={phoneNum}
                  onChange={(e) => setPhoneNum(e.target.value)}
                  placeholder="เช่น 02-123-4567, 081-234-5678"
                  className="w-full text-xs sm:text-sm px-3 py-2 rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-mono"
                />
              </div>
            </div>
          </div>

          {/* Section 4: ลายเซ็นดิจิทัล */}
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                <PenTool className="w-4 h-4 text-blue-600" />
                <span>แก้ไขลายเซ็นดิจิทัล (Digital Signatures)</span>
              </h3>
              <span className="text-[11px] text-slate-400">
                วาดใหม่ หรือคงลายเซ็นเดิมไว้ได้
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <SignaturePad
                id="edit-sender-sign"
                label="ลายเซ็นผู้ส่งเครื่อง"
                subtitle="เจ้าหน้าที่ประจำหอผู้ป่วย / ผู้ส่งมอบ"
                value={senderSign}
                onChange={(dataUrl) => setSenderSign(dataUrl)}
              />

              <SignaturePad
                id="edit-receiver-sign"
                label="ลายเซ็นผู้รับเครื่อง"
                subtitle="ช่างชีวการแพทย์ / ตัวแทนบริษัท"
                value={receiverSign}
                onChange={(dataUrl) => setReceiverSign(dataUrl)}
              />
            </div>
          </div>

          {/* Modal Footer Controls */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={() => {
                onClose();
                onRequestDelete(record);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-xl border border-rose-200 transition-colors"
            >
              <Trash2 className="w-4 h-4 text-rose-600" />
              <span>ลบรายการนี้</span>
            </button>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl transition-colors shadow-2xs"
              >
                ยกเลิก
              </button>

              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 active:bg-blue-900 rounded-xl shadow-xs transition-all disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{isSubmitting ? 'กำลังบันทึก...' : 'บันทึกการแก้ไข'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
