import { adminDb } from "@/lib/firebase-admin";
import * as admin from "firebase-admin";

const DEAD_GREENHOUSE_MARKERS = [
  "the job board you were viewing is no longer active",
  "page not found",
  "job not found",
];

async function isUrlAlive(rawUrl: string): Promise<boolean> {
  if (!rawUrl) return false;
  try {
    const res = await fetch(rawUrl, {
      method: "GET",
      redirect: "follow",
      headers: { "User-Agent": "Mozilla/5.0 PaperinoLinkCheck/1.0" },
      signal: AbortSignal.timeout(6000),
    });
    if (res.status === 404 || res.status === 410) return false;
    if (res.status >= 200 && res.status < 400) {
      const snippet = (await res.text()).slice(0, 4000).toLowerCase();
      if (DEAD_GREENHOUSE_MARKERS.some((m) => snippet.includes(m))) {
        return false;
      }
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

interface RemotiveJob {
  id: number;
  url: string;
  title: string;
  company_name: string;
  job_type?: string;
  candidate_required_location?: string;
  salary?: string;
  tags?: string[];
}

export interface PulseAllSyncResult {
  deadLinksRemoved: number;
  movedToOutOfDate: number;
  expiredDeleted: number;
  remotiveInternships: number;
  remotivePlacements: number;
  totalSynced: number;
}

/**
 * Daily Pulse maintenance & sync:
 * 1. Moves expired items (`deadline < now`) into "Out of Date".
 * 2. Permanently deletes items that have been expired / "Out of Date" for 7+ days.
 * 3. Checks existing Internships/Placements links and removes dead 404 / inactive job boards.
 * 4. Syncs live direct-apply opportunities from Remotive public API (never generic homepages).
 */
export async function syncPulseAllCategoriesToFirestore(): Promise<PulseAllSyncResult> {
  const result: PulseAllSyncResult = {
    deadLinksRemoved: 0,
    movedToOutOfDate: 0,
    expiredDeleted: 0,
    remotiveInternships: 0,
    remotivePlacements: 0,
    totalSynced: 0,
  };

  if (!adminDb) return result;

  const now = Date.now();
  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
  const rollingDeadline = admin.firestore.Timestamp.fromMillis(now + 30 * 24 * 60 * 60 * 1000);
  const createdTs = admin.firestore.Timestamp.fromMillis(now);

  // 1 & 2. Move expired docs to "Out of Date" and delete those older than 7 days past expiry
  const snap = await adminDb.collection("pulse_updates").get();
  for (const docSnap of snap.docs) {
    const d = docSnap.data();
    const deadlineMs = d.deadline?.toDate
      ? d.deadline.toDate().getTime()
      : typeof d.deadline === "number"
      ? d.deadline
      : null;
    const outOfDateAtMs = d.outOfDateAt?.toDate
      ? d.outOfDateAt.toDate().getTime()
      : typeof d.outOfDateAt === "number"
      ? d.outOfDateAt
      : null;

    // Delete Workshops / Events remnants if any
    if (d.category === "Workshops" || d.category === "Events") {
      await docSnap.ref.delete();
      result.expiredDeleted++;
      continue;
    }

    // Auto-delete if Out of Date for 7+ days (or deadline passed 7+ days ago)
    if (
      (outOfDateAtMs && now - outOfDateAtMs >= sevenDaysMs) ||
      (deadlineMs && now - deadlineMs >= sevenDaysMs)
    ) {
      await docSnap.ref.delete();
      result.expiredDeleted++;
      continue;
    }

    // Move expired active items to "Out of Date"
    if (deadlineMs && deadlineMs < now && d.category !== "Out of Date") {
      await docSnap.ref.set(
        {
          category: "Out of Date",
          outOfDateAt: admin.firestore.Timestamp.fromMillis(now),
        },
        { merge: true }
      );
      result.movedToOutOfDate++;
      continue;
    }

    // Remove dead static curated internship/placement links that return 404 or inactive Greenhouse board
    if (
      (d.category === "Internships" || d.category === "Placements") &&
      (docSnap.id.startsWith("auto_int_") || (d.link || "").toLowerCase().includes("greenhouse.io"))
    ) {
      const alive = await isUrlAlive(d.link || d.registrationUrl || d.officialEventUrl || "");
      if (!alive) {
        await docSnap.ref.delete();
        result.deadLinksRemoved++;
      }
    }
  }

  // 3. Fetch live direct-apply jobs/internships from Remotive public API
  try {
    const res = await fetch("https://remotive.com/api/remote-jobs?category=software-dev&limit=25", {
      headers: { "User-Agent": "PaperinoPulseBot/1.0" },
      signal: AbortSignal.timeout(10000),
    });

    if (res.ok) {
      const json = (await res.json()) as { jobs?: RemotiveJob[] };
      const jobs = Array.isArray(json.jobs) ? json.jobs : [];

      for (const job of jobs.slice(0, 16)) {
        if (!job?.url || !job?.title) continue;
        const lowerUrl = job.url.toLowerCase();
        if (lowerUrl.includes("unstop.com") || lowerUrl.includes("unstop.io")) continue;

        const isIntern = /intern|trainee|apprentice/i.test(job.title + " " + (job.job_type || ""));
        const category: "Internships" | "Placements" = isIntern ? "Internships" : "Placements";
        const docId = `remotive_${job.id}`;

        await adminDb.collection("pulse_updates").doc(docId).set(
          {
            title: job.title,
            description: `${job.company_name} is hiring for ${job.title} (${job.candidate_required_location || "Remote"}).${job.salary ? ` Compensation: ${job.salary}.` : ""} Click Apply Now to open the direct job posting.`,
            category,
            organizer: job.company_name,
            location: job.candidate_required_location || "Remote",
            state: "Remote",
            mode: "Online",
            link: job.url,
            officialEventUrl: job.url,
            registrationUrl: job.url,
            sourceName: "Remotive",
            source: "Remotive",
            registrationFee: job.salary || (isIntern ? "Paid Internship" : "Direct Application"),
            priority: "normal",
            isPinned: false,
            verifiedSource: true,
            tags: [category, ...(Array.isArray(job.tags) ? job.tags.slice(0, 4) : [])],
            deadline: rollingDeadline,
            createdAt: createdTs,
            updatedAt: createdTs,
            createdBy: "Paperino Auto Sync",
            autoSynced: true,
          },
          { merge: true }
        );

        if (isIntern) result.remotiveInternships++;
        else result.remotivePlacements++;
      }
    }
  } catch (err: any) {
    console.warn("[Pulse Auto Sync] Remotive fetch notice:", err?.message || err);
  }

  result.totalSynced = result.remotiveInternships + result.remotivePlacements;
  return result;
}
