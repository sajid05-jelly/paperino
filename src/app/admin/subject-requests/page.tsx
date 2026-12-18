"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { collection, query, orderBy, getDocs, doc, updateDoc, deleteDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { CheckCircle2, Trash2, Calendar, User, BookOpen, AlertCircle, Loader2, Sparkles } from "lucide-react";
import { useToast } from "@/components/Toast";
import { useAuth } from "@/context/AuthContext";
import { useBadges } from "@/context/BadgeContext";

interface SubjectRequest {
  id: string;
  departmentId: string;
  departmentName: string;
  courseName: string;
  semesterId: string;
  semesterName: string;
  subjectName: string;
  subjectCode?: string;
  notes?: string;
  requestedBy: string;
  userEmail: string;
  createdAt: any;
  status: "pending" | "completed";
}

export default function SubjectRequestsAdminPage() {
  const [requests, setRequests] = useState<SubjectRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [actioningId, setActioningId] = useState<string | null>(null);
  const { showToast } = useToast();
  const { user } = useAuth();
  const { markAdminSectionSeen } = useBadges();

  useEffect(() => {
    markAdminSectionSeen("subject_requests");
  }, [markAdminSectionSeen]);

  const fetchRequests = async () => {
    if (!user) return;
    try {
      const token = await user.getIdToken();
      const res = await fetch("/api/admin/data?collection=subject_requests", {
        headers: {
          "Authorization": `Bearer ${token}`
        }
      });
      if (res.ok) {
        const list = await res.json();
        setRequests(Array.isArray(list) ? list : []);
        setLoading(false);
        return;
      }
    } catch (apiErr) {
      console.warn("Admin API fetch failed, attempting client Firestore fallback...", apiErr);
    }

    // Client-side Firestore fallback
    try {
      const q = query(collection(db, "subject_requests"), orderBy("createdAt", "desc"));
      const snapshot = await getDocs(q);
      const list = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ...data,
          createdAt: data.createdAt?.toMillis ? data.createdAt.toMillis() : data.createdAt,
        } as SubjectRequest;
      });
      setRequests(list);
    } catch (fallbackErr: any) {
      console.warn("Could not fetch subject requests from fallback:", fallbackErr?.message || fallbackErr);
      setRequests((prev) => (prev.length > 0 ? prev : []));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchRequests();
    }
  }, [user]);

  const handleMarkCompleted = async (id: string) => {
    if (!user) return;
    const reqToAccept = requests.find(r => r.id === id);
    if (!reqToAccept) return;
    
    setActioningId(id);
    try {
      // 1. Insert into dynamic_subjects (so it appears on the course page)
      const name = reqToAccept.subjectName;
      const code = reqToAccept.subjectCode;
      const deptId = reqToAccept.departmentId;
      const semId = reqToAccept.semesterId;
      
      const generatedId = code 
        ? code.toLowerCase().trim().replace(/[^a-z0-9]/g, "") 
        : name.toLowerCase().trim().replace(/[^a-z0-9]/g, "-");
        
      const docId = `${deptId}_sem${semId}_${generatedId}`;

      await setDoc(doc(db, "dynamic_subjects", docId), {
        subjectId: generatedId,
        name: name.trim(),
        code: code ? code.trim() : "",
        departmentId: deptId,
        semesterId: semId,
        createdBy: "system_admin_accept",
        contributorId: reqToAccept.requestedBy || null,
        contributorName: reqToAccept.userEmail ? reqToAccept.userEmail.split('@')[0] : "Contributor",
        status: "approved",
        createdAt: serverTimestamp()
      }, { merge: true });

      try {
        const token = await user.getIdToken();
        const res = await fetch("/api/admin/data", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            action: "update",
            collection: "subject_requests",
            id,
            updateData: { status: "completed" }
          })
        });
        if (!res.ok) throw new Error("API update failed");
      } catch (apiErr) {
        console.warn("Admin API update failed, falling back to direct Firestore...", apiErr);
        try {
          await updateDoc(doc(db, "subject_requests", id), { status: "completed" });
        } catch (clientErr) {
          console.warn("Client fallback update unavailable:", clientErr);
        }
      }

      setRequests(prev => prev.map(req => req.id === id ? { ...req, status: "completed" } : req));
      showToast("Request accepted and subject published.", "success");
    } catch (err: any) {
      console.warn("Failed to update status:", err?.message || err);
      showToast("Failed to update request status.", "error");
    } finally {
      setActioningId(null);
    }
  };

  const handleDeleteRequest = async (id: string) => {
    if (!user) return;
    if (!confirm("Are you sure you want to delete this subject request?")) return;
    setActioningId(id);
    try {
      try {
        const token = await user.getIdToken();
        const res = await fetch("/api/admin/data", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            action: "delete",
            collection: "subject_requests",
            id
          })
        });
        if (!res.ok) throw new Error("API delete failed");
      } catch (apiErr) {
        console.warn("Admin API delete failed, falling back to direct Firestore...", apiErr);
        try {
          await deleteDoc(doc(db, "subject_requests", id));
        } catch (clientErr) {
          console.warn("Client fallback delete unavailable:", clientErr);
        }
      }

      setRequests(prev => prev.filter(req => req.id !== id));
      showToast("Request deleted successfully.", "success");
    } catch (err: any) {
      console.warn("Failed to delete request:", err?.message || err);
      showToast("Failed to delete request.", "error");
    } finally {
      setActioningId(null);
    }
  };

  const formatDate = (timestamp: any) => {
    if (!timestamp) return "Just now";
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  if (loading) {
    return (
      <div className="h-64 flex flex-col items-center justify-center space-y-4">
        <Loader2 className="w-12 h-12 text-[#1E3A2F] animate-spin" />
        <p className="text-[#52525B] animate-pulse">Loading subject requests...</p>
      </div>
    );
  }

  return (
    <div className="w-full space-y-8 animate-in fade-in duration-500">
      
      {/* Unified Queue Notice */}
      <div className="p-5 rounded-2xl bg-[#F0F4F2] border border-[#E5E7EB] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#F0F4F2] flex items-center justify-center text-[#1E3A2F] shrink-0">
            <Sparkles size={20} />
          </div>
          <div>
            <h4 className="text-sm font-bold text-[#111827]">Unified Subject + Material Review Flow</h4>
            <p className="text-xs text-[#52525B]">Empty subjects are no longer created without content. Students now submit subjects with attached study materials directly to the Pending Reviews queue.</p>
          </div>
        </div>
        <Link
          href="/admin/reviews"
          className="px-4 py-2 rounded-xl bg-[#1E3A2F] hover:bg-[#142921] text-white font-bold text-xs whitespace-nowrap transition-all shadow-sm"
        >
          Go to Pending Reviews →
        </Link>
      </div>

      {/* Header Panel */}
      <div className="bg-[#FFFFFF] border border-[#E5E7EB] shadow-xs p-8 rounded-3xl border border-[#E5E7EB] relative overflow-hidden">
        <div className="absolute -right-20 -top-20 w-64 h-64 bg-[#F0F4F2] blur-[80px] rounded-full pointer-events-none"></div>
        <h1 className="text-3xl font-bold text-[#111827] mb-2 flex items-center gap-3">
          <BookOpen className="text-[#1E3A2F]" /> Subject Recommendations
        </h1>
        <p className="text-[#52525B] max-w-2xl">
          Review subject suggestions submitted by students. Approve and configuration-link them in the course list.
        </p>
      </div>

      {requests.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#E5E7EB] shadow-xs p-12 text-center rounded-2xl border border-[#E5E7EB] flex flex-col items-center">
          <AlertCircle className="text-[#52525B] mb-4" size={48} />
          <h3 className="text-lg font-medium text-[#111827]">No Requests Found</h3>
          <p className="text-[#52525B] text-sm mt-1">Students haven't suggested any subjects yet.</p>
        </div>
      ) : (
        <div className="bg-[#FFFFFF] border border-[#E5E7EB] shadow-xs rounded-2xl border border-[#E5E7EB] overflow-hidden shadow-2xl">
          
          {/* Desktop Table View */}
          <div className="hidden lg:block">
            <table className="w-full text-left border-collapse table-fixed">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-[#FAFAFA] text-[#1E3A2F] text-xs font-semibold uppercase tracking-wider">
                  <th className="py-4 px-4 w-[25%]">Subject</th>
                  <th className="py-4 px-4 w-[25%]">Department / Course</th>
                  <th className="py-4 px-4 whitespace-nowrap">Semester</th>
                  <th className="py-4 px-4 w-[20%]">Requested By</th>
                  <th className="py-4 px-4 whitespace-nowrap">Status</th>
                  <th className="py-4 px-4 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="text-[#52525B] text-sm font-medium">
                {requests.map((req) => (
                  <tr key={req.id} className="border-b border-[#E5E7EB] hover:bg-[#FAFAFA] transition-colors">
                    <td className="py-4 px-4">
                      <p className="text-[#111827] font-bold">{req.subjectName}</p>
                      {req.subjectCode && <p className="text-xs text-[#1E3A2F] font-bold tracking-widest mt-0.5">{req.subjectCode}</p>}
                      {req.notes && <p className="text-xs text-[#52525B] italic font-light mt-1.5 max-w-[200px] md:max-w-xs">{req.notes}</p>}
                    </td>
                    <td className="py-4 px-4">
                      <p className="text-[#111827]">{req.departmentName}</p>
                      <p className="text-xs text-[#52525B]">{req.courseName}</p>
                    </td>
                    <td className="py-4 px-4 text-[#1E3A2F] font-bold whitespace-nowrap">{req.semesterName}</td>
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-1.5 text-[#111827] truncate">
                        <User size={13} className="flex-shrink-0" /> <span className="truncate">{req.requestedBy}</span>
                      </div>
                      <p className="text-xs text-[#52525B] truncate w-full">{req.userEmail}</p>
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                        req.status === "completed" ? "bg-[#F0F4F2] text-emerald-700" : "bg-amber-500/20 text-[#B8890D]"
                      }`}>
                        {req.status}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-right space-x-2 whitespace-nowrap">
                      {req.status === "pending" && (
                        <button
                          onClick={() => handleMarkCompleted(req.id)}
                          disabled={actioningId === req.id}
                          className="p-2 rounded-lg bg-emerald-500/10 hover:bg-[#F0F4F2] border border-emerald-500/20 text-emerald-700 hover:text-[#1E3A2F] transition-colors cursor-pointer"
                          title="Mark as Completed"
                        >
                          <CheckCircle2 size={16} />
                        </button>
                      )}
                      <button
                        onClick={() => handleDeleteRequest(req.id)}
                        disabled={actioningId === req.id}
                        className="p-2 rounded-lg bg-rose-500/10 hover:bg-rose-100 border border-rose-500/20 text-rose-700 hover:text-rose-700 transition-colors cursor-pointer"
                        title="Delete Request"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Card Layout */}
          <div className="block lg:hidden divide-y divide-white/5">
            {requests.map((req) => (
              <div key={req.id} className="p-6 space-y-4 hover:bg-[#FAFAFA] transition-colors">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-[#111827] leading-tight">{req.subjectName}</h3>
                    {req.subjectCode && <p className="text-xs text-[#1E3A2F] font-bold tracking-widest mt-1">{req.subjectCode}</p>}
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                    req.status === "completed" ? "bg-[#F0F4F2] text-emerald-700" : "bg-amber-500/20 text-[#B8890D]"
                  }`}>
                    {req.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-y-2 text-xs text-[#52525B]">
                  <div>
                    <span className="text-[10px] text-[#52525B] uppercase tracking-widest font-semibold block">Department</span>
                    <span className="text-[#111827] mt-0.5 block">{req.departmentName}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-[#52525B] uppercase tracking-widest font-semibold block">Semester</span>
                    <span className="text-[#1E3A2F] font-bold mt-0.5 block">{req.semesterName}</span>
                  </div>
                  <div className="col-span-2 pt-1">
                    <span className="text-[10px] text-[#52525B] uppercase tracking-widest font-semibold block">Requested By</span>
                    <span className="text-[#111827] mt-0.5 block">{req.requestedBy} ({req.userEmail})</span>
                  </div>
                  {req.notes && (
                    <div className="col-span-2 bg-[#FFFFFF] border border-[#E5E7EB] p-3 rounded-xl mt-1">
                      <span className="text-[10px] text-[#52525B] uppercase tracking-widest font-semibold block mb-1">Notes</span>
                      <p className="text-xs text-[#52525B] italic leading-relaxed font-light">{req.notes}</p>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-end pt-2 border-t border-[#E5E7EB]">
                  <div className="flex gap-2">
                    {req.status === "pending" && (
                      <button
                        onClick={() => handleMarkCompleted(req.id)}
                        disabled={actioningId === req.id}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 hover:text-[#1E3A2F] text-xs font-bold rounded-xl transition-colors cursor-pointer"
                      >
                        <CheckCircle2 size={13} /> Complete
                      </button>
                    )}
                    <button
                      onClick={() => handleDeleteRequest(req.id)}
                      disabled={actioningId === req.id}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-500/10 border border-rose-500/20 text-rose-700 hover:text-rose-700 text-xs font-bold rounded-xl transition-colors cursor-pointer"
                    >
                      <Trash2 size={13} /> Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

        </div>
      )}

    </div>
  );
}