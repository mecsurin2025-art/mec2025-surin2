import { useState, useEffect, useCallback } from 'react';
import { Navbar } from './components/Navbar';
import { DashboardStats } from './components/DashboardStats';
import { RecordsTable } from './components/RecordsTable';
import { NewRecordModal } from './components/NewRecordModal';
import { EditRecordModal } from './components/EditRecordModal';
import { DeleteConfirmModal } from './components/DeleteConfirmModal';
import { RecordDetailModal } from './components/RecordDetailModal';
import { GasConfigModal } from './components/GasConfigModal';
import { LoginScreen } from './components/LoginScreen';
import { MedicalRecord, DashboardData, FilterStatus } from './types';
import { computeDashboardFromRecords } from './services/gasService';
import {
  subscribeToMedicalRecords,
  fetchMedicalRecordsOnce,
  seedSampleRecordsToFirestore,
} from './services/firestoreService';
import { useFirebaseAuth } from './contexts/FirebaseContext';
import { computeNextRecordNo } from './utils/recordValidation';
import { CheckCircle, AlertCircle, Database, Loader2, Sparkles } from 'lucide-react';

export default function App() {
  const { user, authReady, isSigningIn, authError, signInWithGoogle, signOutUser } =
    useFirebaseAuth();

  const [records, setRecords] = useState<MedicalRecord[]>([]);
  const [stats, setStats] = useState<DashboardData>({
    total: 0,
    alertCount: 0,
    alertItems: [],
    inProgressCount: 0,
    completedCount: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSeeding, setIsSeeding] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<FilterStatus>('all');

  // Modals
  const [isNewRecordOpen, setIsNewRecordOpen] = useState(false);
  const [selectedRecordForDetail, setSelectedRecordForDetail] =
    useState<MedicalRecord | null>(null);
  const [selectedRecordForEdit, setSelectedRecordForEdit] =
    useState<MedicalRecord | null>(null);
  const [recordToDelete, setRecordToDelete] = useState<MedicalRecord | null>(null);
  const [isGasConfigOpen, setIsGasConfigOpen] = useState(false);

  // Toast notification
  const [toastMessage, setToastMessage] = useState<{
    text: string;
    type: 'success' | 'error';
  } | null>(null);

  const showToast = useCallback((text: string, type: 'success' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  }, []);

  // Realtime Firestore subscription gated on auth readiness and signed-in user
  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setRecords([]);
      setStats(computeDashboardFromRecords([]));
      setIsLoading(false);
      setDataError(null);
      return;
    }

    setIsLoading(true);
    setDataError(null);

    const unsubscribe = subscribeToMedicalRecords(
      user,
      (data) => {
        setRecords(data);
        setStats(computeDashboardFromRecords(data));
        setIsLoading(false);
      },
      (err) => {
        console.error('Firestore listener error:', err);
        setDataError('ไม่สามารถเชื่อมต่อฐานข้อมูล Firebase ได้ กรุณาตรวจสอบสิทธิ์หรือลองใหม่อีกครั้ง');
        setIsLoading(false);
        showToast('ไม่สามารถดึงข้อมูลจากฐานข้อมูลได้', 'error');
      }
    );

    return unsubscribe;
  }, [authReady, user, showToast]);

  // Manual one-time refresh button
  const fetchAllData = useCallback(async () => {
    if (!user) return;
    setIsLoading(true);
    setDataError(null);
    try {
      const data = await fetchMedicalRecordsOnce(user);
      setRecords(data);
      setStats(computeDashboardFromRecords(data));
    } catch (err) {
      console.error('Error refreshing medical equipment records:', err);
      setDataError('ไม่สามารถรีเฟรชข้อมูลได้ กรุณาลองใหม่อีกครั้ง');
      showToast('ไม่สามารถดึงข้อมูลได้ กรุณาลองใหม่อีกครั้ง', 'error');
    } finally {
      setIsLoading(false);
    }
  }, [user, showToast]);

  const handleSeedSamples = async () => {
    if (!user || isSeeding) return;
    setIsSeeding(true);
    try {
      const count = await seedSampleRecordsToFirestore(user);
      showToast(`เพิ่มข้อมูลตัวอย่าง ${count} รายการลงฐานข้อมูลเรียบร้อยแล้ว`, 'success');
    } catch (err) {
      console.error('Error seeding samples:', err);
      showToast('ไม่สามารถโหลดข้อมูลตัวอย่างได้ กรุณาลองใหม่อีกครั้ง', 'error');
    } finally {
      setIsSeeding(false);
    }
  };

  // Handler when a new record is added (optimistic sync alongside onSnapshot)
  const handleNewRecordSuccess = (newRecord: MedicalRecord) => {
    setRecords((prev) => {
      if (newRecord.docId && prev.some((r) => r.docId === newRecord.docId)) {
        return prev;
      }
      const updated = [newRecord, ...prev];
      setStats(computeDashboardFromRecords(updated));
      return updated;
    });
    showToast(
      `บันทึกรายการ #${newRecord.id} (${newRecord.deviceName}) ลงฐานข้อมูลแล้ว!`,
      'success'
    );
  };

  // Handler when a record is updated/edited
  const handleUpdateRecordSuccess = (updatedRecord: MedicalRecord) => {
    setRecords((prev) => {
      const updated = prev.map((r) =>
        (r.docId && updatedRecord.docId
          ? r.docId === updatedRecord.docId
          : String(r.id) === String(updatedRecord.id))
          ? updatedRecord
          : r
      );
      setStats(computeDashboardFromRecords(updated));
      return updated;
    });
    if (
      selectedRecordForDetail &&
      (selectedRecordForDetail.docId && updatedRecord.docId
        ? selectedRecordForDetail.docId === updatedRecord.docId
        : String(selectedRecordForDetail.id) === String(updatedRecord.id))
    ) {
      setSelectedRecordForDetail(updatedRecord);
    }
    showToast(
      `แก้ไขข้อมูลรายการ #${updatedRecord.id} (${updatedRecord.deviceName}) สำเร็จ!`,
      'success'
    );
  };

  // Handler when a record is deleted
  const handleDeleteRecordSuccess = (deletedId: number | string) => {
    setRecords((prev) => {
      const updated = prev.filter(
        (r) => String(r.docId ?? r.id) !== String(deletedId) && String(r.id) !== String(deletedId)
      );
      setStats(computeDashboardFromRecords(updated));
      return updated;
    });
    if (
      selectedRecordForDetail &&
      (String(selectedRecordForDetail.docId ?? selectedRecordForDetail.id) === String(deletedId) ||
        String(selectedRecordForDetail.id) === String(deletedId))
    ) {
      setSelectedRecordForDetail(null);
    }
    showToast('ลบรายการออกจากฐานข้อมูลเรียบร้อยแล้ว', 'success');
  };

  const nextIdSuggestion = computeNextRecordNo(records);

  // Loading auth state
  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-3 text-slate-600">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        <p className="text-sm font-medium">กำลังเตรียมระบบ...</p>
      </div>
    );
  }

  // Require Google Sign-In before reading/writing Firestore
  if (!user) {
    return (
      <LoginScreen
        onSignIn={signInWithGoogle}
        isSigningIn={isSigningIn}
        authError={authError}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col antialiased">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-4 right-4 z-50 transition-all transform ease-out duration-300"
        >
          <div
            className={`flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-xs sm:text-sm font-medium ${
              toastMessage.type === 'success'
                ? 'bg-emerald-800 text-white border-emerald-700'
                : 'bg-rose-800 text-white border-rose-700'
            }`}
          >
            {toastMessage.type === 'success' ? (
              <CheckCircle className="w-4 h-4 text-emerald-300 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-300 shrink-0" />
            )}
            <span>{toastMessage.text}</span>
          </div>
        </div>
      )}

      {/* Top Navbar */}
      <Navbar
        onOpenNewRecord={() => setIsNewRecordOpen(true)}
        onOpenGasConfig={() => setIsGasConfigOpen(true)}
        onRefresh={fetchAllData}
        isLoading={isLoading}
        alertCount={stats.alertCount}
        user={user}
        onSignOut={signOutUser}
      />

      {/* Main Content Dashboard */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {dataError && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm"
          >
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
              <span>{dataError}</span>
            </div>
            <button
              type="button"
              onClick={fetchAllData}
              className="px-3 py-1.5 rounded-lg bg-white border border-rose-200 text-rose-700 font-medium hover:bg-rose-100 transition-colors shrink-0 cursor-pointer"
            >
              ลองใหม่
            </button>
          </div>
        )}

        {/* KPI Metrics & Overdue Alert */}
        <DashboardStats
          stats={stats}
          activeFilter={activeFilter}
          onSelectFilter={setActiveFilter}
        />

        {/* Explicit user-triggered sample seeding prompt when collection is empty */}
        {!isLoading && !dataError && records.length === 0 && (
          <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
                <Database className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  ยังไม่มีรายการเครื่องมือแพทย์ในฐานข้อมูล
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  เริ่มต้นด้วยการกด &quot;บันทึกรายการ&quot; เพื่อเพิ่มรายการใหม่ หรือโหลดข้อมูลตัวอย่าง 10 รายการเพื่อทดลองใช้งาน
                </p>
              </div>
            </div>
            <button
              id="btn-seed-samples"
              type="button"
              onClick={handleSeedSamples}
              disabled={isSeeding}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-blue-700 bg-white border border-blue-300 hover:bg-blue-100 transition-colors shrink-0 disabled:opacity-60 cursor-pointer"
            >
              {isSeeding ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              <span>{isSeeding ? 'กำลังโหลดตัวอย่าง...' : 'โหลดข้อมูลตัวอย่าง'}</span>
            </button>
          </div>
        )}

        {/* Records Data Table */}
        <RecordsTable
          records={records}
          activeFilter={activeFilter}
          onSelectFilter={setActiveFilter}
          onViewRecord={(record) => setSelectedRecordForDetail(record)}
          onEditRecord={(record) => setSelectedRecordForEdit(record)}
          onDeleteRecord={(record) => setRecordToDelete(record)}
          alertCount={stats.alertCount}
        />
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-4 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-2">
          <div>
            <span>ระบบบันทึกรับ-ส่งเครื่องมือแพทย์ &bull; กลุ่มงานวิศวกรรมการแพทย์</span>
          </div>
          <div className="flex items-center gap-2">
            <Database className="w-3.5 h-3.5 text-emerald-600" />
            <span>ฐานข้อมูล Firebase Firestore</span>
          </div>
        </div>
      </footer>

      {/* New Record Modal */}
      <NewRecordModal
        isOpen={isNewRecordOpen}
        onClose={() => setIsNewRecordOpen(false)}
        onSuccess={handleNewRecordSuccess}
        nextIdSuggestion={nextIdSuggestion}
        user={user}
        existingRecords={records}
      />

      {/* Edit Record Modal */}
      <EditRecordModal
        isOpen={!!selectedRecordForEdit}
        record={selectedRecordForEdit}
        onClose={() => setSelectedRecordForEdit(null)}
        onSuccess={handleUpdateRecordSuccess}
        onRequestDelete={(record) => setRecordToDelete(record)}
      />

      {/* Delete Confirmation Modal */}
      <DeleteConfirmModal
        record={recordToDelete}
        onClose={() => setRecordToDelete(null)}
        onSuccess={handleDeleteRecordSuccess}
      />

      {/* Record Inspection / Printable Slip Modal */}
      <RecordDetailModal
        record={selectedRecordForDetail}
        onClose={() => setSelectedRecordForDetail(null)}
        onEditRecord={(record) => setSelectedRecordForEdit(record)}
        onDeleteRecord={(record) => setRecordToDelete(record)}
      />

      {/* Tools / Sample Data / Legacy GAS Reference Modal */}
      <GasConfigModal
        isOpen={isGasConfigOpen}
        onClose={() => setIsGasConfigOpen(false)}
        onResetData={handleSeedSamples}
      />
    </div>
  );
}
