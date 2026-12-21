import React, { useState } from 'react';
import {
  X,
  FileSpreadsheet,
  Check,
  Copy,
  ExternalLink,
  RotateCcw,
  Info,
  Link,
  Code2,
} from 'lucide-react';
import {
  getStoredGasUrl,
  setStoredGasUrl,
  isGasEnvironment,
} from '../services/gasService';

interface GasConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  onResetData: () => void;
}

export const GasConfigModal: React.FC<GasConfigModalProps> = ({
  isOpen,
  onClose,
  onResetData,
}) => {
  const [gasUrl, setGasUrl] = useState<string>(getStoredGasUrl());
  const [copiedCode, setCopiedCode] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [confirmSeed, setConfirmSeed] = useState(false);
  const inGas = isGasEnvironment();

  if (!isOpen) return null;

  const gasCodeSnippet = `function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
      .setTitle('ระบบบันทึกรับ-ส่งเครื่องมือแพทย์')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function appendData(data) {
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    var lastRow = sheet.getLastRow();
    var nextId = lastRow === 0 ? 1 : lastRow; 
    
    var transactionDate = data.transactionDate ? data.transactionDate : Utilities.formatDate(new Date(), "GMT+7", "dd-MM-yyyy HH:mm:ss");
    var folder = getOrCreateFolder("Medical_Signatures");
    
    var senderSignUrl = "";
    if (data.senderSign && data.senderSign.indexOf("data:image") === 0) {
      senderSignUrl = saveBase64ImageToDrive(data.senderSign, "Sender_" + nextId + "_" + Date.now(), folder);
    }
    
    var receiverSignUrl = "";
    if (data.receiverSign && data.receiverSign.indexOf("data:image") === 0) {
      receiverSignUrl = saveBase64ImageToDrive(data.receiverSign, "Receiver_" + nextId + "_" + Date.now(), folder);
    }

    sheet.appendRow([
      nextId,
      transactionDate,
      data.actionType || '',
      data.repairNo || '',
      data.location || '',
      data.deviceName || '',
      data.equipmentId || '',
      data.brand || '',
      data.model || '',
      data.symptom || '',
      senderSignUrl,
      receiverSignUrl,
      data.companyName || '',
      data.phoneNum || ''
    ]);
    
    Utilities.sleep(500); 
    SpreadsheetApp.flush();
    return { status: "success", message: "บันทึกข้อมูลเรียบร้อยแล้ว!" };
  } catch (error) {
    return { status: "error", message: error.toString() };
  }
}

function getOrCreateFolder(folderName) {
  var folders = DriveApp.getFoldersByName(folderName);
  if (folders.hasNext()) return folders.next();
  return DriveApp.createFolder(folderName);
}

function saveBase64ImageToDrive(base64Data, fileName, folder) {
  try {
    var parts = base64Data.split(";base64,");
    var contentType = parts[0].split(":")[1];
    var decoded = Utilities.base64Decode(parts[1]);
    var blob = Utilities.newBlob(decoded, contentType, fileName + ".png");
    var file = folder.createFile(blob);
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    return file.getUrl();
  } catch (e) {
    return "บันทึกภาพไม่สำเร็จ";
  }
}

function getAllRecords() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  var rows = sheet.getDataRange().getValues();
  if (rows.length <= 1) return [];
  
  var allRecords = [];
  var now = new Date();
  for (var i = rows.length - 1; i >= 1; i--) {
    var row = rows[i];
    var dateStr = row[1] || '';
    var actionType = row[2] || 'รับเข้าเครื่อง';
    var statusText = actionType;
    var badgeClass = actionType === 'รับเข้าเครื่อง' ? 'bg-success' : 'bg-primary';

    if (dateStr && actionType === "รับเข้าเครื่อง") {
      var itemDate = new Date(dateStr);
      if (!isNaN(itemDate.getTime())) {
        var diffTime = Math.abs(now - itemDate);
        var diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        if (diffDays >= 30) {
          statusText = "รับเข้า (เกิน 30 วัน: " + diffDays + " วัน)";
          badgeClass = "bg-danger";
        } else {
          statusText = "รับเข้า (" + diffDays + " วัน)";
          badgeClass = "bg-success";
        }
      }
    }

    allRecords.push({
      id: row[0] || '-',
      date: dateStr,
      actionType: actionType,
      repairNo: row[3] || '-',
      location: row[4] || '-',
      deviceName: row[5] || '-',
      equipmentId: row[6] || '-',
      brand: row[7] || '-',
      model: row[8] || '-',
      symptom: row[9] || '-',
      senderSign: row[10] || '',
      receiverSign: row[11] || '',
      company: row[12] || '-',
      phone: row[13] || '-',
      statusText: statusText,
      badgeClass: badgeClass 
    });
  }
  return allRecords;
}

// 4. แก้ไขข้อมูลรายการตาม ID
function updateData(id, data) {
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    var rows = sheet.getDataRange().getValues();
    for (var i = 1; i < rows.length; i++) {
      if (String(rows[i][0]) === String(id)) {
        var rowIdx = i + 1;
        if (data.date !== undefined) sheet.getRange(rowIdx, 2).setValue(data.date);
        if (data.actionType !== undefined) sheet.getRange(rowIdx, 3).setValue(data.actionType);
        if (data.repairNo !== undefined) sheet.getRange(rowIdx, 4).setValue(data.repairNo);
        if (data.location !== undefined) sheet.getRange(rowIdx, 5).setValue(data.location);
        if (data.deviceName !== undefined) sheet.getRange(rowIdx, 6).setValue(data.deviceName);
        if (data.equipmentId !== undefined) sheet.getRange(rowIdx, 7).setValue(data.equipmentId);
        if (data.brand !== undefined) sheet.getRange(rowIdx, 8).setValue(data.brand);
        if (data.model !== undefined) sheet.getRange(rowIdx, 9).setValue(data.model);
        if (data.symptom !== undefined) sheet.getRange(rowIdx, 10).setValue(data.symptom);
        if (data.company !== undefined) sheet.getRange(rowIdx, 13).setValue(data.company);
        if (data.phone !== undefined) sheet.getRange(rowIdx, 14).setValue(data.phone);
        
        SpreadsheetApp.flush();
        return { status: "success", message: "แก้ไขข้อมูลเรียบร้อยแล้ว!" };
      }
    }
    return { status: "error", message: "ไม่พบรายการที่ต้องการแก้ไข" };
  } catch (error) {
    return { status: "error", message: error.toString() };
  }
}

// 5. ลบรายการตาม ID ออกทันที
function deleteData(id) {
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    var rows = sheet.getDataRange().getValues();
    for (var i = 1; i < rows.length; i++) {
      if (String(rows[i][0]) === String(id)) {
        sheet.deleteRow(i + 1);
        SpreadsheetApp.flush();
        return { status: "success", message: "ลบข้อมูลเรียบร้อยแล้ว!" };
      }
    }
    return { status: "error", message: "ไม่พบรายการที่ต้องการลบ" };
  } catch (error) {
    return { status: "error", message: error.toString() };
  }
}`;

  const handleSave = () => {
    setStoredGasUrl(gasUrl);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(gasCodeSnippet);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleReset = () => {
    setConfirmSeed(false);
    onResetData();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden my-6">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                ตั้งค่าเชื่อมต่อ Google Sheet & Google Apps Script
              </h3>
              <p className="text-xs text-slate-500">
                เชื่อมต่อตารางบันทึกข้อมูลกับ Google Sheets และโฟลเดอร์ Google Drive
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto text-xs">
          {/* Status info */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3">
            <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <div className="text-slate-600 space-y-1">
              <p className="font-semibold text-slate-800">สถานะฐานข้อมูลปัจจุบัน:</p>
              <p>
                <span className="text-emerald-700 font-medium">
                  ระบบใช้ Firebase Firestore เป็นฐานข้อมูลหลัก ข้อมูลทุกการเพิ่ม แก้ไข และลบจะถูกบันทึกและซิงค์ขึ้นคลาวด์โดยอัตโนมัติ
                </span>
              </p>
              {inGas && (
                <p className="text-slate-600">
                  ตรวจพบสภาพแวดล้อม Google Apps Script เสริม
                </p>
              )}
            </div>
          </div>

          {/* Web App URL input */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700 flex items-center gap-1.5">
              <Link className="w-3.5 h-3.5 text-blue-600" />
              <span>Google Apps Script Web App URL (ถ้าต้องการเชื่อมต่อ Google Sheet ออนไลน์)</span>
            </label>
            <div className="flex gap-2">
              <input
                type="url"
                value={gasUrl}
                onChange={(e) => setGasUrl(e.target.value)}
                placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                className="flex-1 text-xs py-2 px-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono"
              />
              <button
                type="button"
                onClick={handleSave}
                className="inline-flex items-center gap-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
              >
                {savedSuccess ? <Check className="w-3.5 h-3.5" /> : null}
                <span>{savedSuccess ? 'บันทึกแล้ว' : 'บันทึก URL'}</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-400">
              เมื่อนำโค้ด Apps Script ไป Deploy เป็น Web App (สิทธิ์: Anyone) สามารถนำ URL มาวางที่นี่ได้
            </p>
          </div>

          {/* Code Reference Accordion */}
          <div className="space-y-2 border-t border-slate-200 pt-4">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                <Code2 className="w-3.5 h-3.5 text-slate-500" />
                <span>โค้ด Google Apps Script (Code.gs) ของคุณ</span>
              </span>
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 rounded transition-colors"
              >
                {copiedCode ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                <span>{copiedCode ? 'คัดลอกแล้ว!' : 'คัดลอกโค้ด'}</span>
              </button>
            </div>

            <pre className="p-3 rounded-lg bg-slate-900 text-slate-100 font-mono text-[11px] overflow-x-auto max-h-48 leading-relaxed">
              {gasCodeSnippet}
            </pre>
          </div>

          {/* Seed Demo Data */}
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-amber-900">โหลดข้อมูลตัวอย่างเริ่มต้นเข้าสู่ Firebase</p>
              <p className="text-[11px] text-amber-700 mt-0.5">
                เพิ่มชุดข้อมูลตัวอย่างเครื่องมือแพทย์ของโรงพยาบาล 10 รายการ (ICU, ER, OR, เครื่องค้างเกิน 30 วัน)
              </p>
            </div>
            {confirmSeed ? (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setConfirmSeed(false)}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 bg-white border border-slate-200 hover:bg-slate-100 cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 cursor-pointer"
                >
                  ยืนยันโหลดตัวอย่าง
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmSeed(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-amber-900 bg-white border border-amber-300 hover:bg-amber-100 transition-colors shrink-0 shadow-2xs cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>โหลดข้อมูลตัวอย่าง</span>
              </button>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors"
          >
            ปิด
          </button>
        </div>
      </div>
    </div>
  );
};
