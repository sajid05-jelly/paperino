"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { 
  BookOpen, 
  Search, 
  X, 
  Trash2, 
  Edit2, 
  ExternalLink, 
  Plus, 
  Loader2, 
  AlertTriangle,
  FileText,
  Sparkles,
  RefreshCw
} from "lucide-react";
import { useSubjects, Subject } from "@/context/SubjectsContext";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/Toast";
import dynamic from "next/dynamic";
import { collection, query, getDocs, limit } from "firebase/firestore";
import { db } from "@/lib/firebase";
import verifiedMaterialsData from "@/data/verified_materials.json";
import { getSubjectSeoPath } from "@/lib/seoUtils";

const AddSubjectModal = dynamic(() => import("@/components/AddSubjectModal"), { ssr: false });

const getInitialCounts = (): Record<string, number> => {
  const counts: Record<string, number> = {};
  if (Array.isArray(verifiedMaterialsData)) {
    verifiedMaterialsData.forEach((m: any) => {
      const sId = String(m.subjectId || "").toLowerCase().trim();
      if (sId) counts[sId] = (counts[sId] || 0) + 1;
    });
  }
  return counts;
};

export default function AdminSubjectsPage() {
  const { user, isAdmin } = useAuth();
  const { allSubjectsList, loading: subjectsLoading, deleteSubject, editSubject, refreshSubjects } = useSubjects();
  const { showToast } = useToast();

  const [searchQuery, setSearchQuery] = useState("");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // Material counts per subject: start with static verified baseline so counts never show 0 incorrectly
  const [materialsCountMap, setMaterialsCountMap] = useState<Record<string, number>>(() => getInitialCounts());
  const [loadingCounts, setLoadingCounts] = useState(false);

  // Delete modal state
  const [subjectToDelete, setSubjectToDelete] = useState<Subject | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Edit modal state
  const [subjectToEdit, setSubjectToEdit] = useState<Subject | null>(null);
  const [editName, setEditName] = useState("");
  const [editCode, setEditCode] = useState("");
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    try {
      await refreshSubjects(true);
      const token = user ? await user.getIdToken() : null;
      const res = await fetch("/api/admin/subject-material-counts?refresh=true", {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      if (res.ok) {
        const data = await res.json();
        if (data.counts) setMaterialsCountMap(prev => ({ ...prev, ...data.counts }));
      }
      showToast("Subjects list refreshed from database.", "success");
    } catch (err: any) {
      showToast("Failed to refresh subjects.", "error");
    } finally {
      setIsRefreshing(false);
    }
  };

  // Always fetch fresh real-time subjects when Admin opens Manage Subjects
  useEffect(() => {
    refreshSubjects(true).catch(() => {});
  }, []);

  // Fetch materials to calculate counts per subject via resilient Server API
  useEffect(() => {
    if (!user) return;
    let isMounted = true;
    const fetchMaterialCounts = async () => {
      try {
        const token = await user.getIdToken();
        const res = await fetch("/api/admin/subject-material-counts", {
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        if (res.ok) {
          const data = await res.json();
          if (data.success && data.counts && isMounted) {
            setMaterialsCountMap(prev => ({ ...prev, ...data.counts }));
            setLoadingCounts(false);
            return;
          }
        }
      } catch (err) {
        console.warn("[AdminSubjectsPage] API material counts notice, using client fallback:", err);
      }

      // Client-side fallback
      try {
        const q = query(collection(db, "materials"), limit(1000));
        const snap = await getDocs(q);
        const counts: Record<string, number> = {};
        snap.forEach(docSnap => {
          const data = docSnap.data();
          const sId = String(data.subjectId || "").toLowerCase().trim();
          if (sId) {
            counts[sId] = (counts[sId] || 0) + 1;
          }
        });
        if (isMounted) {
          setMaterialsCountMap(prev => ({ ...prev, ...counts }));
          setLoadingCounts(false);
        }
      } catch (err) {
        if (isMounted) setLoadingCounts(false);
      }
    };

    fetchMaterialCounts();
    return () => { isMounted = false; };
  }, [user]);

  // Filter subjects in real time
  const filteredSubjects = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return allSubjectsList;
    return allSubjectsList.filter(sub => {
      const nameMatch = (sub.name || "").toLowerCase().includes(q);
      const codeMatch = (sub.code || "").toLowerCase().includes(q);
      const idMatch = (sub.id || "").toLowerCase().includes(q);
      return nameMatch || codeMatch || idMatch;
    });
  }, [allSubjectsList, searchQuery]);

  // Handle Delete Subject
  const handleConfirmDelete = async () => {
    if (!subjectToDelete) return;
    setIsDeleting(true);
    try {
      await deleteSubject(
        subjectToDelete.id, 
        subjectToDelete.departmentId || "btech", 
        subjectToDelete.semesterId || "1"
      );
      showToast(`Subject "${subjectToDelete.name}" and all materials were permanently deleted.`, "success");
      setSubjectToDelete(null);
    } catch (err: any) {
      console.error("Failed to delete subject:", err);
      showToast(err.message || "Failed to delete subject. Please try again.", "error");
    } finally {
      setIsDeleting(false);
    }
  };

  // Open Edit Modal
  const handleOpenEdit = (sub: Subject) => {
    setSubjectToEdit(sub);
    setEditName(sub.name || "");
    setEditCode(sub.code || "");
  };

  // Save Edit Subject
  const handleSaveEdit = async () => {
    if (!subjectToEdit || !editName.trim()) {
      showToast("Subject name cannot be empty.", "error");
      return;
    }
    setIsSavingEdit(true);
    try {
      await editSubject(
        subjectToEdit.id,
        editName.trim(),
        editCode.trim(),
        subjectToEdit.departmentId || "btech",
        subjectToEdit.semesterId || "1"
      );
      showToast("Subject details updated successfully.", "success");
      setSubjectToEdit(null);
    } catch (err: any) {
      console.error("Failed to edit subject:", err);
      showToast(err.message || "Failed to update subject.", "error");
    } finally {
      setIsSavingEdit(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#FFFFFF] border border-[#E5E7EB] shadow-xs p-6 rounded-2xl border border-[#E5E7EB]">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <BookOpen className="text-[#1E3A2F]" size={24} />
            <h1 className="text-2xl font-bold text-[#111827] tracking-tight">Manage Subjects</h1>
          </div>
          <p className="text-sm text-[#52525B]">
            View, search, edit, or permanently remove subjects and all their study materials.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleManualRefresh}
            disabled={isRefreshing}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#FAFAFA] hover:bg-[#F0F4F2] border border-[#E5E7EB] text-[#52525B] hover:text-[#111827] font-medium text-sm transition-all cursor-pointer disabled:opacity-50"
            title="Refresh subjects directory from database"
          >
            <RefreshCw size={15} className={isRefreshing ? "animate-spin text-[#1E3A2F]" : ""} />
            <span>Refresh</span>
          </button>

          <button
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1E3A2F] hover:bg-[#142921] text-white font-semibold text-sm transition-all shadow-sm cursor-pointer"
          >
            <Plus size={16} />
            <span>Add New Subject</span>
          </button>
        </div>
      </div>

      {/* Elongated Real-Time Search Bar */}
      <div className="bg-[#FFFFFF] border border-[#E5E7EB] shadow-xs p-4 rounded-2xl border border-[#E5E7EB] space-y-3">
        <div className="relative w-full">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#52525B]" size={20} />
          <input
            type="text"
            placeholder="Search subjects by name or subject code (e.g. Data Structures, 21CSC201J)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-12 py-3.5 bg-[#FAFAFA] border border-[#E5E7EB] rounded-xl text-[#111827] placeholder-gray-500 text-sm md:text-base focus:outline-none focus:border-[#1E3A2F] focus:ring-1 focus:ring-purple-500/50 transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-[#52525B] hover:text-[#111827] transition-colors cursor-pointer"
              title="Clear search"
            >
              <X size={18} />
            </button>
          )}
        </div>

        <div className="flex items-center justify-between text-xs text-[#52525B] px-1">
          <span>
            Showing <strong className="text-[#111827]">{filteredSubjects.length}</strong> of <strong className="text-[#111827]">{allSubjectsList.length}</strong> subjects
          </span>
          {searchQuery && (
            <button 
              onClick={() => setSearchQuery("")}
              className="text-[#1E3A2F] hover:text-[#1E3A2F] transition-colors cursor-pointer"
            >
              Reset filter
            </button>
          )}
        </div>
      </div>

      {/* Subjects List */}
      <div className="space-y-3">
        {subjectsLoading ? (
          <div className="bg-[#FFFFFF] border border-[#E5E7EB] shadow-xs p-12 text-center rounded-2xl border border-[#E5E7EB]">
            <Loader2 className="animate-spin mx-auto text-[#1E3A2F] mb-3" size={32} />
            <p className="text-[#52525B] text-sm">Loading subjects directory...</p>
          </div>
        ) : filteredSubjects.length === 0 ? (
          <div className="bg-[#FFFFFF] border border-[#E5E7EB] shadow-xs p-12 text-center rounded-2xl border border-[#E5E7EB]">
            <BookOpen className="mx-auto text-[#52525B] mb-3" size={36} />
            <h3 className="text-[#111827] font-semibold mb-1">No subjects found</h3>
            <p className="text-[#52525B] text-xs max-w-md mx-auto">
              {searchQuery 
                ? `No subjects match "${searchQuery}". Check spelling or add a new subject.`
                : "No subjects are currently configured."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredSubjects.map((sub) => {
              const cleanId = String(sub.id).toLowerCase().trim();
              const cleanCode = String(sub.code || "").toLowerCase().trim();
              const matCount = materialsCountMap[cleanId] ?? (cleanCode ? materialsCountMap[cleanCode] : 0) ?? 0;
              const subjectPageUrl = getSubjectSeoPath(sub);

              return (
                <div
                  key={`${sub.departmentId}_${sub.semesterId}_${sub.id}`}
                  className="bg-[#FFFFFF] border border-[#E5E7EB] shadow-xs p-5 rounded-2xl border border-[#E5E7EB] flex flex-col justify-between hover:border-[#E5E7EB] transition-all duration-200 group"
                >
                  <div>
                    {/* Top Row: Code Badge + Material Count */}
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      {sub.code ? (
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#1E3A2F] bg-[#F0F4F2] border border-[#E5E7EB] px-2.5 py-0.5 rounded-full">
                          {sub.code}
                        </span>
                      ) : (
                        <span className="text-[10px] text-[#52525B] italic">No Code</span>
                      )}

                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#52525B] bg-[#FAFAFA] border border-[#E5E7EB] px-2 py-0.5 rounded-full">
                        <FileText size={11} className="text-[#1E3A2F]" />
                        <span>{loadingCounts ? "..." : `${matCount} materials`}</span>
                      </span>
                    </div>

                    {/* Subject Name */}
                    <h3 className="text-base font-bold text-[#111827] group-hover:text-[#111827] transition-colors line-clamp-2 mb-1">
                      {sub.name}
                    </h3>

                    {/* Subject ID slug */}
                    <p className="text-[11px] text-[#52525B] font-mono truncate">
                      ID: {sub.id}
                    </p>
                  </div>

                  {/* Actions Bar */}
                  <div className="pt-4 mt-4 border-t border-[#E5E7EB] flex items-center justify-between gap-2">
                    <Link
                      href={subjectPageUrl}
                      target="_blank"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#52525B] hover:text-[#111827] bg-[#FAFAFA] hover:bg-[#F0F4F2] px-3 py-1.5 rounded-xl border border-[#E5E7EB] transition-all"
                    >
                      <span>View</span>
                      <ExternalLink size={12} />
                    </Link>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleOpenEdit(sub)}
                        className="p-2 rounded-xl bg-[#FAFAFA] hover:bg-[#F0F4F2] text-[#52525B] hover:text-[#111827] border border-[#E5E7EB] transition-colors cursor-pointer"
                        title="Edit Subject Name / Code"
                      >
                        <Edit2 size={15} />
                      </button>

                      <button
                        onClick={() => setSubjectToDelete(sub)}
                        className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-100 text-rose-700 hover:text-rose-700 border border-rose-500/20 transition-colors cursor-pointer"
                        title="Delete Entire Subject"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {subjectToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#FFFFFF] backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-[#FFFFFF] border border-rose-200 p-6 rounded-3xl max-w-md w-full shadow-sm animate-in zoom-in-95 duration-200">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-200 flex items-center justify-center text-rose-700 mb-4">
              <AlertTriangle size={24} />
            </div>

            <h3 className="text-xl font-bold text-[#111827] mb-2">Permanently Delete Subject?</h3>
            
            <p className="text-sm text-[#52525B] mb-4 leading-relaxed">
              Are you sure you want to completely remove <strong className="text-[#111827]">"{subjectToDelete.name}"</strong>?
            </p>

            <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-3.5 mb-6 text-xs text-rose-700 space-y-1">
              <p className="font-semibold flex items-center gap-1.5">
                <Trash2 size={13} /> This action cannot be undone!
              </p>
              <p className="text-rose-700/80">
                The subject will be completely removed from the entire platform, and all attached study materials (notes, PYQs, and question banks) will be permanently deleted.
              </p>
            </div>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setSubjectToDelete(null)}
                disabled={isDeleting}
                className="px-4 py-2.5 rounded-xl border border-[#E5E7EB] text-[#52525B] hover:text-[#111827] hover:bg-[#FAFAFA] text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-[#111827] text-sm font-bold shadow-sm transition-all cursor-pointer disabled:opacity-50"
              >
                {isDeleting ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 size={16} />
                    <span>Yes, Delete Subject</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Subject Modal */}
      {subjectToEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#FFFFFF] backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-[#FFFFFF] border border-[#E5E7EB] p-6 rounded-3xl max-w-md w-full shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-[#111827] flex items-center gap-2">
                <Edit2 size={20} className="text-[#1E3A2F]" />
                Edit Subject Details
              </h3>
              <button
                onClick={() => setSubjectToEdit(null)}
                className="text-[#52525B] hover:text-[#111827] transition-colors cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-xs font-semibold text-[#52525B] uppercase tracking-wider mb-2">
                  Subject Name *
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="e.g. Data Structures and Algorithms"
                  className="w-full px-4 py-3 bg-[#FAFAFA] border border-[#E5E7EB] rounded-xl text-[#111827] text-sm focus:outline-none focus:border-purple-500 transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#52525B] uppercase tracking-wider mb-2">
                  Subject Code (optional)
                </label>
                <input
                  type="text"
                  value={editCode}
                  onChange={(e) => setEditCode(e.target.value)}
                  placeholder="e.g. 21CSC201J"
                  className="w-full px-4 py-3 bg-[#FAFAFA] border border-[#E5E7EB] rounded-xl text-[#111827] text-sm focus:outline-none focus:border-purple-500 transition-all"
                />
              </div>

              <div className="text-[11px] text-[#52525B] bg-[#FAFAFA] p-3 rounded-xl border border-[#E5E7EB]">
                <span>Subject ID: </span>
                <span className="font-mono text-[#1E3A2F]">{subjectToEdit.id}</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setSubjectToEdit(null)}
                disabled={isSavingEdit}
                className="px-4 py-2.5 rounded-xl border border-[#E5E7EB] text-[#52525B] hover:text-[#111827] hover:bg-[#FAFAFA] text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleSaveEdit}
                disabled={isSavingEdit || !editName.trim()}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1E3A2F] hover:bg-[#142921] text-white text-sm font-bold shadow-sm transition-all cursor-pointer disabled:opacity-50"
              >
                {isSavingEdit ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <span>Save Changes</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Subject Modal */}
      <AddSubjectModal
        isOpen={isAddModalOpen}
        onClose={() => {
          setIsAddModalOpen(false);
          refreshSubjects(true).catch(() => {});
        }}
      />
    </div>
  );
}