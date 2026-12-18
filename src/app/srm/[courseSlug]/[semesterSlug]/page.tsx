import { notFound, permanentRedirect } from "next/navigation";
import { getStaticUnifiedData } from "@/lib/unifiedSubjectData";

export default async function SrmSemesterPage({
  params,
}: {
  params: Promise<{ courseSlug: string; semesterSlug: string }>;
}) {
  const { courseSlug, semesterSlug } = await params;
  const { departments, subjects } = getStaticUnifiedData();
  const slug = (courseSlug || "").toLowerCase();
  const semNum = parseInt((semesterSlug || "").replace(/^semester-/, ""), 10);
  const isKnownDept =
    slug === "btech" ||
    departments.some((d) => d.id.toLowerCase() === slug || d.code.toLowerCase() === slug) ||
    subjects.some((s) => s.departmentId.toLowerCase() === slug);

  if (!isKnownDept || isNaN(semNum) || semNum < 1 || semNum > 10) {
    notFound();
  }

  permanentRedirect("/courses");
}