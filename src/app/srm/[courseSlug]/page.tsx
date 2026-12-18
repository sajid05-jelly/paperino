import { notFound, permanentRedirect } from "next/navigation";
import { getStaticUnifiedData } from "@/lib/unifiedSubjectData";

export default async function SrmCoursePage({
  params,
}: {
  params: Promise<{ courseSlug: string }>;
}) {
  const { courseSlug } = await params;
  const { departments, subjects } = getStaticUnifiedData();
  const slug = (courseSlug || "").toLowerCase();
  const isKnownDept =
    slug === "btech" ||
    departments.some((d) => d.id.toLowerCase() === slug || d.code.toLowerCase() === slug) ||
    subjects.some((s) => s.departmentId.toLowerCase() === slug);

  if (!isKnownDept) {
    notFound();
  }

  permanentRedirect("/courses");
}