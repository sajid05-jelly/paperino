import { NextRequest, NextResponse } from "next/server";
import { verifyServerAuth } from "@/lib/auth-verify";
import { upsertDynamicSubject } from "@/lib/dynamicSubjectsStore";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get("Authorization");
    const verifiedUser = await verifyServerAuth(authHeader);

    if (!verifiedUser) {
      return NextResponse.json(
        { error: "Unauthorized. Please sign in to create a course." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const {
      departmentId,
      semesterId,
      name,
      code,
      sections = [],
      creatorName,
      creatorEmail
    } = body;

    if (!departmentId || !semesterId || !name?.trim()) {
      return NextResponse.json(
        { error: "Department, semester, and subject name are required." },
        { status: 400 }
      );
    }

    const adminEmails = [
      "mohamedsajid.sa@gmail.com",
      "sudharajsekar2005@gmail.com",
      "admin.paperinoirfan27@gmail.com",
      "admin.paperinosam14@gmail.com",
      "gameplayitlifeitis@gmail.com",
      "gameplayitlifeis@gmail.com",
      "gameplayitlife@gmail.com",
      "dejasvini28@gmail.com",
      "kaushika13official@gmail.com"
    ];
    const isAdmin = verifiedUser.role === "admin" || (verifiedUser.email && adminEmails.includes(verifiedUser.email.toLowerCase().trim()));
    const status = isAdmin ? "approved" : "pending";

    // Dual-write to MongoDB + Firestore so Firestore quota exhaustion never drops course creation
    const persisted = await upsertDynamicSubject({
      name: name.trim(),
      code: code ? code.trim() : "",
      departmentId,
      semesterId: String(semesterId),
      sections: Array.isArray(sections) ? sections : [],
      status,
      createdBy: verifiedUser.uid,
      contributorId: verifiedUser.uid,
      contributorName: creatorName || verifiedUser.email?.split("@")[0] || "User",
      creatorName: creatorName || verifiedUser.email?.split("@")[0] || "User",
      creatorEmail: creatorEmail || verifiedUser.email || null,
    });

    return NextResponse.json({
      success: true,
      subjectId: persisted.subjectId,
      docId: persisted.docId,
      status,
      subject: persisted.subject,
    });
  } catch (error: any) {
    console.error("Error creating course via API:", error);
    return NextResponse.json(
      { error: error.message || "Failed to create course." },
      { status: 500 }
    );
  }
}
