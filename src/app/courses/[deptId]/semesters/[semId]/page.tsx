import { notFound, permanentRedirect } from "next/navigation";
import { getStaticUnifiedData } from "@/lib/unifiedSubjectData";

export default async function SemesterSubjectsPage({
  params,
}: {
  params: Promise<{ deptId: string; semId: string }>;
}) {
  const { deptId, semId } = await params;
  const { departments, subjects } = getStaticUnifiedData();
  const slug = (deptId || "").toLowerCase();
  const semNum = parseInt((semId || "").replace(/^semester-/, ""), 10);
  const isKnownDept =
    slug === "btech" ||
    departments.some((d) => d.id.toLowerCase() === slug || d.code.toLowerCase() === slug) ||
    subjects.some((s) => s.departmentId.toLowerCase() === slug);

  if (!isKnownDept || isNaN(semNum) || semNum < 1 || semNum > 10) {
    notFound();
  }

  permanentRedirect("/courses");
}