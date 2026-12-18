"use client";

import { useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import { collection, query, where, getDocs } from "firebase/firestore";
import { Download, FileText, Loader2, Check, Award } from "lucide-react";

import { triggerSecureDownload, extractDriveFileId, getDriveViewUrl } from "@/lib/driveUtils";
import { useToast } from "@/components/Toast";
import { resolveContributorCreditName } from "@/lib/contributorAttribution";

interface Material {
  id: string;
  title: string;
  category: string;
  fileId?: string;
  fileUrl?: string;
  fileName?: string;
  status?: string;
  uploadedBy?: string;
  uploaderName?: string;
  creatorName?: string;
}

// In-Memory Materials Cache by session
const materialsCache = new Map<string, Material[]>();

export default function MaterialsList({ departmentId, semesterId, subjectId }: { departmentId: string, semesterId: string, subjectId: string }) {
  const [materials, setMaterials] = useState<Material[]>([]);
  const [loading, setLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadedId, setDownloadedId] = useState<string | null>(null);
  const { showToast, dismissToast } = useToast();

  useEffect(() => {
    const fetchMaterials = async () => {
      const cacheKey = `${departmentId}_${semesterId}_${subjectId}`;
      if (materialsCache.has(cacheKey)) {
        setMaterials(materialsCache.get(cacheKey) || []);
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        let data: Material[] | null = null;
        try {
          const params = new URLSearchParams({
            departmentId,
            semesterId,
            subjectId,
          });
          const res = await fetch(`/api/materials?${params.toString()}`);
          if (res.ok) {
            const json = await res.json();
            if (Array.isArray(json?.materials)) {
              data = json.materials;
            }
          }
        } catch {}

        if (data === null) {
          const q = query(
            collection(db, "materials"),
            where("departmentId", "==", departmentId),
            where("semesterId", "==", semesterId),
            where("subjectId", "==", subjectId),
            where("status", "==", "approved") // Added explicit approval filter to narrow down scans
          );
          const snapshot = await getDocs(q);
          data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Material));
        }

        materialsCache.set(cacheKey, data);
        setMaterials(data);
      } catch (error) {
        console.error("Error fetching materials:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchMaterials();
  }, [departmentId, semesterId, subjectId]);

  if (loading) return <div className="text-[#52525B] text-sm py-4">Loading materials...</div>;
  if (materials.length === 0) return <div className="text-[#52525B] text-sm py-4">No materials uploaded yet.</div>;

  const getIconColor = (category: string) => {
    if (category === "notes") return "text-[#1E3A2F]";
    if (category === "pyq") return "text-[#1E3A2F]";
    return "text-[#1E3A2F]";
  };

  const handleDownload = async (mat: Material) => {
    if (downloadingId === mat.id) return;
    setDownloadingId(mat.id);
    const success = await triggerSecureDownload(mat, showToast, dismissToast, (loadingState) => {
      if (!loadingState) setDownloadingId(null);
    });
    if (success) {
      setDownloadedId(mat.id);
      setTimeout(() => {
        setDownloadedId(prev => (prev === mat.id ? null : prev));
      }, 2500);
    }
  };

  return (
    <div className="space-y-3">
      {materials.map((mat) => {
        const creditName = resolveContributorCreditName(mat);
        const driveId = extractDriveFileId(mat.fileId || "") || extractDriveFileId(mat.fileUrl || "");
        const driveViewHref = driveId ? getDriveViewUrl(driveId) : "";
        const rowContent = (
          <>
            <div className="flex items-center gap-3 min-w-0 pr-2">
              <FileText className={`${getIconColor(mat.category)} shrink-0`} size={18} />
              <div className="min-w-0">
                <span className="text-sm text-[#0F0F0F] font-medium block truncate">{mat.title}</span>
                {creditName && (
                  <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-[#0F0F0F] bg-[#D4AF37]/25 border border-[#0F0F0F]/25 px-2 py-0.5 rounded-full max-w-full truncate">
                    <Award size={10} className="shrink-0 text-[#1A3A2A]" />
                    <span className="truncate">Contributed by {creditName}</span>
                  </span>
                )}
              </div>
            </div>
          {downloadingId === mat.id ? (
            <Loader2 size={16} className="text-[#1A3A2A] animate-spin" />
          ) : downloadedId === mat.id ? (
            <div className="flex items-center gap-1 text-[#1A3A2A] font-bold text-xs">
              <Check size={16} />
              <span>Downloaded</span>
            </div>
          ) : (
            <Download size={16} className="text-[#52525B] group-hover:text-[#0F0F0F] shrink-0" />
          )}
          </>
        );

        if (driveViewHref) {
          return (
            <a
              key={mat.id}
              href={driveViewHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                setDownloadedId(mat.id);
                setTimeout(() => {
                  setDownloadedId(prev => (prev === mat.id ? null : prev));
                }, 2500);
              }}
              title={`Open in Google Drive — ${mat.title}`}
              className="w-full flex items-center justify-between p-3 bg-[#FFFFFF] rounded-lg hover:bg-[#1A3A2A]/5 transition-colors cursor-pointer border border-[#0F0F0F]/20 hover:border-[#0F0F0F] group text-left"
            >
              {rowContent}
            </a>
          );
        }

        return (
          <button
            key={mat.id}
            disabled={downloadingId === mat.id}
            onClick={() => handleDownload(mat)}
            title={downloadingId === mat.id ? "Downloading..." : downloadedId === mat.id ? "Downloaded" : `Download ${mat.title}`}
            className="w-full flex items-center justify-between p-3 bg-[#FFFFFF] rounded-lg hover:bg-[#1A3A2A]/5 transition-colors cursor-pointer border border-[#0F0F0F]/20 hover:border-[#0F0F0F] group text-left disabled:opacity-75 disabled:cursor-not-allowed"
          >
            {rowContent}
        </button>
        );
      })}
    </div>
  );
}
