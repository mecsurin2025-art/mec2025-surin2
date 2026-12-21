import React, { useState, useEffect } from 'react';
import type { User } from 'firebase/auth';
import {
  X,
  PlusCircle,
  Stethoscope,
  Building2,
  PenTool,
  Check,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import { NewRecordFormData, MedicalRecord } from '../types';
import { SignaturePad } from './SignaturePad';
import { formatNowGASString } from '../utils/dateUtils';
import { createMedicalRecordInFirestore } from '../services/firestoreService';

interface NewRecordModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (newRecord: MedicalRecord) => void;
  nextIdSuggestion: number;
  user: User;
  existingRecords: MedicalRecord[];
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
  { name: 'เครื่องฟื้นคืนคลื่นหัวใจด้วยไฟฟ้า (Defibrillator)', brand: 'Mindray', model: 'BeneHeart D3' },
  { name: 'เครื่องควบคุมการให้สารละลาย (Infusion Pump)', brand: 'Terumo', model: 'TE-LM700' },
  { name: 'เครื่องควบคุมการให้สารละลายด้วยกระบอกฉีดยา (Syringe Pump)', brand: 'Fresenius Kabi', model: 'Injectomat Agilia' },
  { name: 'เครื่องติดตามสัญญาณชีพระดับสูง (Patient Monitor)', brand: 'GE Healthcare', model: 'B450' },
  { name: 'เครื่องวัดความดันโลหิตอัตโนมัติชนิดสอดแขน', brand: 'Omron', model: 'HBP-9030' },
  { name: 'เครื่องดูดเสมหะและของเหลวระบบไฟฟ้า (Suction Unit)', brand: 'Atmos', model: 'C 361' },
  { name: 'เครื่องตรวจคลื่นไฟฟ้าหัวใจ (12 Leads EKG)', brand: 'Nihon Kohden', model: 'Cardiofax M' },
];

export const NewRecordModal: React.FC<NewRecordModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  nextIdSuggestion,
  user,
  existingRecords,
}) => {
  const [actionType, setActionType] = useState<'รับเข้าเครื่อง' | 'ส่งออกเครื่อง'>('รับเข้าเครื่อง');
  const [transactionDate, setTransactionDate] = useState<string>(formatNowGASString());
  const [repairNo, setRepairNo] = useState<string>(`REP-69-${nextIdSuggestion.toString().padStart(4, '0')}`);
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

  useEffect(() => {
    if (isOpen) {
      setActionType('รับเข้าเครื่อง');
      setTransactionDate(formatNowGASString());
      setRepairNo(`REP-69-${nextIdSuggestion.toString().padStart(4, '0')}`);
      setLocation('');
      setDeviceName('');
      setEquipmentId('');
      setBrand('');
      setModel('');
      setSymptom('');
      setCompanyName('');
      setPhoneNum('');
      setSenderSign('');
      setReceiverSign('');
      setErrorMessage(null);
    }
  }, [isOpen, nextIdSuggestion]);

  if (!isOpen) return null;

  const handleSelectQuickDevice = (d: { name: string; brand: string; model: string }) => {
    setDeviceName(d.name);
    if (!brand) setBrand(d.brand);
    if (!model) setModel(d.model);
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

    const payload: NewRecordFormData = {
      actionType,
      transactionDate: transactionDate || formatNowGASString(),
      repairNo: repairNo.trim() || `REP-69-${nextIdSuggestion.toString().padStart(4, '0')}`,
      location: location.trim(),
      deviceName: deviceName.trim(),
      equipmentId: equipmentId.trim() || 'ไม่ได้ระบุ',
      brand: brand.trim() || '-',
      model: model.trim() || '-',
      symptom: symptom.trim() || '-',
      senderSign,
      receiverSign,
      companyName: companyName.trim() || '-',
      phoneNum: phoneNum.trim() || '-',
    };

    try {
      const res = await createMedicalRecordInFirestore(user, payload, existingRecords);
      if (res.status === 'success' && res.newRecord) {
        onSuccess(res.newRecord);
        onClose();
      } else {
        setErrorMessage(res.message || 'เกิดข้อผิดพลาดในการบันทึกข้อมูล');
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'ไม่สามารถบันทึกข้อมูลได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-3xl bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden my-6">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center">
              <PlusCircle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                บันทึกรายการรับ-ส่งเครื่องมือแพทย์
              </h3>
              <p className="text-xs text-slate-500">
                กรอกรายละเอียดเครื่องมือแพทย์พร้อมบันทึกลายเซ็นดิจิทัล
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body / Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {errorMessage && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Section 1: ประเภทรายการ & วันที่ & เลขที่ใบซ่อม */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200/80">
            {/* Action Type */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                ประเภทรายการ (รับเข้า-ส่งออก) <span className="text-rose-500">*</span>
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setActionType('รับเข้าเครื่อง')}
                  className={`py-2 px-2 text-xs font-medium rounded-lg border text-center transition-all ${
                    actionType === 'รับเข้าเครื่อง'
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  รับเข้าเครื่อง
                </button>
                <button
                  type="button"
                  onClick={() => setActionType('ส่งออกเครื่อง')}
                  className={`py-2 px-2 text-xs font-medium rounded-lg border text-center transition-all ${
                    actionType === 'ส่งออกเครื่อง'
                      ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  ส่งออกเครื่อง
                </button>
              </div>
            </div>

            {/* Date */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                วันที่และเวลาทำรายการ
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={transactionDate}
                  onChange={(e) => setTransactionDate(e.target.value)}
                  placeholder="dd-MM-yyyy HH:mm:ss"
                  className="w-full text-xs py-2 px-3 bg-white border border-slate-200 rounded-lg text-slate-800 font-mono focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setTransactionDate(formatNowGASString())}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-blue-600 hover:text-blue-800"
                >
                  ตอนนี้
                </button>
              </div>
            </div>

            {/* Repair No */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                เลขที่ใบซ่อม / เอกสาร
              </label>
              <input
                type="text"
                value={repairNo}
                onChange={(e) => setRepairNo(e.target.value)}
                placeholder="เช่น REP-69-0081"
                className="w-full text-xs py-2 px-3 bg-white border border-slate-200 rounded-lg text-slate-800 font-mono focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Section 2: ข้อมูลเครื่องมือแพทย์ & หน่วยงาน */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Stethoscope className="w-3.5 h-3.5 text-blue-600" />
              <span>ข้อมูลเครื่องมือแพทย์และหน่วยงาน</span>
            </h4>

            {/* Quick picker for common devices */}
            <div className="p-2.5 rounded-lg bg-blue-50/50 border border-blue-100 flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-blue-800 flex items-center gap-1 mr-1">
                <Sparkles className="w-3 h-3 text-blue-600" />
                เลือกด่วน:
              </span>
              {COMMON_DEVICES.slice(0, 4).map((d) => (
                <button
                  key={d.name}
                  type="button"
                  onClick={() => handleSelectQuickDevice(d)}
                  className="text-[11px] bg-white text-blue-700 border border-blue-200 px-2 py-0.5 rounded-md hover:bg-blue-100/70 transition-colors"
                >
                  {d.name.split(' (')[0]}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Device Name */}
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  ชื่อเครื่องมือแพทย์ <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={deviceName}
                  onChange={(e) => setDeviceName(e.target.value)}
                  placeholder="เช่น เครื่องช่วยหายใจ, Defibrillator"
                  className="w-full text-xs py-2 px-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  required
                />
              </div>

              {/* Equipment ID */}
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  หมายเลขครุภัณฑ์ (Asset ID)
                </label>
                <input
                  type="text"
                  value={equipmentId}
                  onChange={(e) => setEquipmentId(e.target.value)}
                  placeholder="เช่น 6510-001-0042/66"
                  className="w-full text-xs py-2 px-3 border border-slate-200 rounded-lg font-mono focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              {/* Location (Ward/Department) */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-slate-700">
                    หน่วยงานที่ส่งเครื่อง <span className="text-rose-500">*</span>
                  </label>
                </div>
                <div className="relative">
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="เช่น หอผู้ป่วยวิกฤต (ICU), ห้องผ่าตัด"
                    list="departments-list"
                    className="w-full text-xs py-2 px-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    required
                  />
                  <datalist id="departments-list">
                    {COMMON_DEPARTMENTS.map((dept) => (
                      <option key={dept} value={dept} />
                    ))}
                  </datalist>
                </div>
              </div>

              {/* Brand & Model */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">ยี่ห้อ (Brand)</label>
                  <input
                    type="text"
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    placeholder="เช่น Philips, Dräger"
                    className="w-full text-xs py-2 px-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">รุ่น (Model)</label>
                  <input
                    type="text"
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    placeholder="เช่น Evita V300"
                    className="w-full text-xs py-2 px-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Symptom / Reason */}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                อาการเสีย / สาเหตุการส่ง / รายละเอียดงาน
              </label>
              <textarea
                rows={2}
                value={symptom}
                onChange={(e) => setSymptom(e.target.value)}
                placeholder="ระบุอาการผิดปกติ ชิ้นส่วนที่ชำรุด หรือวัตถุประสงค์ (เช่น ตรวจเช็คประจำปี, ซ่อมชุดเซนเซอร์)"
                className="w-full text-xs p-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Section 3: บริษัท & เบอร์ติดต่อ */}
          <div className="space-y-3 pt-1">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-blue-600" />
              <span>ข้อมูลบริษัทคู่สัญญา / ช่างผู้รับผิดชอบ</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  ชื่อบริษัท / หน่วยซ่อมบำรุง
                </label>
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="เช่น บจก. เมดิคอล เซอร์วิส หรือ ศูนย์เครื่องมือแพทย์ รพ."
                  className="w-full text-xs py-2 px-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  เบอร์โทรติดต่อ
                </label>
                <input
                  type="text"
                  value={phoneNum}
                  onChange={(e) => setPhoneNum(e.target.value)}
                  placeholder="เช่น 02-123-4567, 081-999-8888 หรือ เบอร์ต่อภายใน"
                  className="w-full text-xs py-2 px-3 border border-slate-200 rounded-lg font-mono focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Section 4: ลายเซ็นผู้ส่ง & ลายเซ็นผู้รับ */}
          <div className="space-y-3 pt-2 border-t border-slate-200">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <PenTool className="w-3.5 h-3.5 text-blue-600" />
                <span>ลงลายมือชื่ออิเล็กทรอนิกส์ (Digital Signatures)</span>
              </h4>
              <span className="text-[11px] text-slate-400">ใช้นิ้วหรือเมาส์วาดลายเซ็น</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <SignaturePad
                id="pad-sender-sign"
                label="ลายเซ็นผู้ส่งเครื่อง"
                subtitle="เจ้าหน้าที่ประจำหอผู้ป่วย / ผู้ส่ง"
                value={senderSign}
                onChange={setSenderSign}
              />
              <SignaturePad
                id="pad-receiver-sign"
                label="ลายเซ็นผู้รับเครื่อง"
                subtitle="ช่างเครื่องมือแพทย์ / บริษัทผู้รับ"
                value={receiverSign}
                onChange={setReceiverSign}
              />
            </div>
          </div>

          {/* Modal Footer CTA */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
            >
              ยกเลิก
            </button>
            <button
              id="btn-submit-record"
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 px-5 py-2 text-xs sm:text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 disabled:opacity-50 rounded-lg shadow-xs shadow-blue-500/20 transition-all"
            >
              {isSubmitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>กำลังบันทึกข้อมูล...</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  <span>บันทึกข้อมูลเรียบร้อย</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
