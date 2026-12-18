import { notFound, permanentRedirect } from "next/navigation";
import { getStaticUnifiedData } from "@/lib/unifiedSubjectData";

export default async function DepartmentSemestersPage({
  params,
}: {
  params: Promise<{ deptId: string }>;
}) {
  const { deptId } = await params;
  const { departments, subjects } = getStaticUnifiedData();
  const slug = (deptId || "").toLowerCase();
  const isKnownDept =
    slug === "btech" ||
    departments.some((d) => d.id.toLowerCase() === slug || d.code.toLowerCase() === slug) ||
    subjects.some((s) => s.departmentId.toLowerCase() === slug);

  if (!isKnownDept) {
    notFound();
  }

  permanentRedirect("/courses");
}