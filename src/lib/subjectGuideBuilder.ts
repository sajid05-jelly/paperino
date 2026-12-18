export interface SubjectGuideInput {
  subjectName: string;
  subjectCode?: string;
  deptName: string;
  deptCode?: string;
  semId: string;
  materials?: Array<{ title?: string; fileName?: string; category?: string }>;
}

export interface SubjectFaqItem {
  question: string;
  answer: string;
}

export interface SubjectGuideOutput {
  focusHeading: string;
  focusBody: string;
  examHeading: string;
  examBody: string;
  toolsHeading: string;
  guideLinks: { label: string; href: string }[];
  highlights: string[];
  examSessions: string[];
  unitLabels: string[];
  coverageSummary: string;
  faqs: SubjectFaqItem[];
}

type DomainKind =
  | "math"
  | "programming"
  | "ai_ml"
  | "systems_network"
  | "electronics"
  | "core_eng"
  | "management"
  | "health_bio"
  | "humanities"
  | "general";

function classifySubjectDomain(name: string, deptName: string, code: string): DomainKind {
  const n = `${name} ${code}`.toLowerCase();
  const d = deptName.toLowerCase();

  if (/\b(calculus|algebra|mathematics|maths|probability|statistics|transforms|discrete|numerical|differential|quantitative|graph theory)\b/.test(n)) {
    return "math";
  }
  if (/\b(artificial intelligence|machine learning|deep learning|neural|nlp|natural language|computer vision|data science|data mining|pattern recognition|generative|robotics)\b/.test(n)) {
    return "ai_ml";
  }
  if (/\b(programming|data structure|algorithm|python|java\b|c\+\+|object oriented|oops|web development|full stack|software engineering|compiler|design and analysis)\b/.test(n)) {
    return "programming";
  }
  if (/\b(operating system|database|dbms|computer network|cyber|cryptography|cloud|distributed|virtual|security|blockchain|iot|linux|web technology)\b/.test(n)) {
    return "systems_network";
  }
  if (/\b(vlsi|digital|circuit|signal|microprocessor|microcontroller|embedded|semiconductor|antenna|radar|electromagnetic|communication|control system|power electronics|instrumentation)\b/.test(n)) {
    return "electronics";
  }
  if (/\b(anatomy|physiology|biochem|pathology|pharmacology|microbiology|nursing|cardio|perfusion|optometry|medical|genetics|molecular|biotech|clinical)\b/.test(n) || /allied|health|nursing/.test(d)) {
    return "health_bio";
  }
  if (/\b(accounting|finance|marketing|management|economics|commerce|business|entrepreneurship|operations research|human resource|organizational|supply chain)\b/.test(n) || /mba|bba|b\.?com/.test(d)) {
    return "management";
  }
  if (/\b(thermodynamics|fluid|strength of materials|concrete|structural|surveying|manufacturing|kinematics|heat transfer|aerodynamics|mechatronics|cad|cnc|robotics|geotechnical|concrete)\b/.test(n)) {
    return "core_eng";
  }
  if (/\b(english|tamil|french|german|japanese|constitution|ethics|law|sociology|psychology|philosophy|value education|environmental)\b/.test(n)) {
    return "humanities";
  }
  return "general";
}

export function buildSubjectStudyGuide(input: SubjectGuideInput): SubjectGuideOutput {
  const { subjectName, subjectCode, deptName, deptCode, semId, materials = [] } = input;
  const codeText = subjectCode ? ` (${subjectCode})` : "";
  const domain = classifySubjectDomain(subjectName, deptName, subjectCode || "");
  const semNum = parseInt(String(semId || "1").replace(/\D/g, ""), 10) || 1;

  let focusHeading = `Core ${deptCode || "Course"} Focus`;
  let focusBody = `Break ${subjectName}${codeText} into unit-by-unit concepts, definitions, and standard problem templates before tackling mixed questions.`;
  let examHeading = "End-Sem & Cycle Test Approach";
  let examBody = `Compare at least two recent Semester ${semNum} PYQ papers for ${subjectName} to spot recurring 8-mark and 15-mark Part-C questions.`;

  switch (domain) {
    case "math":
      focusHeading = "Theorem & Formula Mastery";
      focusBody = `Keep a one-page formula sheet for ${subjectName}${codeText} covering standard identities, boundary conditions, and transform pairs. Practice solving 5–6 varied problems by hand per module.`;
      examHeading = "Numerical Accuracy Strategy";
      examBody = `University math grading awards step marks cleanly - write every substitution, matrix step, and integral limit explicitly to protect marks even on long calculations.`;
      break;
    case "programming":
      focusHeading = "Dry-Run & Algorithm Tracing";
      focusBody = `Do not just memorize syntax for ${subjectName}${codeText}. Trace sample inputs line-by-line on paper and analyze best/worst-case time complexity before Cycle Tests.`;
      examHeading = "Code & Lab Readiness";
      examBody = `Pair written theory answers with clean pseudocode, edge-case checks, and block diagrams - both Part-B logic questions and lab viva evaluate clean implementation habits.`;
      break;
    case "ai_ml":
      focusHeading = "Model Intuition & Math Basis";
      focusBody = `In ${subjectName}${codeText}, connect intuition with objective functions, evaluation metrics (precision, recall, RMSE), and training workflows across real datasets.`;
      examHeading = "Architecture & Case Problems";
      examBody = `Long 15-mark questions often ask for step-by-step derivations (backpropagation, clustering steps, Bayes updates) or comparative trade-offs between algorithms.`;
      break;
    case "systems_network":
      focusHeading = "Architecture & Protocol Flow";
      focusBody = `Sketch packet flows, state transitions, and schema diagrams while revising ${subjectName}${codeText}. Visual mastery simplifies scheduling, SQL normalization, and protocol questions.`;
      examHeading = "Scenario & Numerical Practice";
      examBody = `Prepare numerical variants (subnetting, deadlock graphs, disk scheduling, normalization steps) from past papers - they reliably account for 35–45% of end-semester marks.`;
      break;
    case "electronics":
      focusHeading = "Circuit & Timing Diagrams";
      focusBody = `For ${subjectName}${codeText}, label pinouts, K-maps, truth tables, and Bode/timing plots neatly. Clear circuit schematics carry heavy weight in internal and university evaluations.`;
      examHeading = "Derivation & Design Steps";
      examBody = `Verify unit prefixes (mA, kHz, ns) on every circuit calculation and practice design problems under timed conditions before CT2 and finals.`;
      break;
    case "health_bio":
      focusHeading = "Terminology & Pathway Diagrams";
      focusBody = `Organize ${subjectName}${codeText} using labeled anatomical diagrams, physiological flowcharts, and structured tabular comparisons for rapid retention.`;
      examHeading = "Clinical & Essay Structure";
      examBody = `Format long answers clearly under Definition, Mechanism/Pathway, Applied Clinical Significance, and Labeled Diagram headings for maximum examiner clarity.`;
      break;
    case "management":
      focusHeading = "Frameworks & Financial Formulas";
      focusBody = `Combine conceptual frameworks in ${subjectName}${codeText} with worked ledger, ratio, or decision-matrix calculations rather than memorizing definitions alone.`;
      examHeading = "Case-Study Presentation";
      examBody = `Back management answers with bulleted real-world company examples, SWOT/matrix tables, and crisp conclusions in Part-C case questions.`;
      break;
    case "core_eng":
      focusHeading = "Free-Body & Governing Laws";
      focusBody = `Always begin ${subjectName}${codeText} problems by listing given data, assumptions, SI units, and neat free-body or thermodynamic cycle sketches.`;
      examHeading = "Design & Standards Precision";
      examBody = `Keep standard code tables/data books practiced ahead of exams and cross-check dimensional consistency across every final numerical result.`;
      break;
    case "humanities":
      focusHeading = "Structured Theme Revision";
      focusBody = `Summarize each module of ${subjectName}${codeText} into key themes, statutory sections, or grammatical rules so 2-mark and 12-mark responses stay focused.`;
      examHeading = "Concise Answer Formatting";
      examBody = `Use numbered subheadings and crisp examples instead of dense unbroken paragraphs to finish comprehension and essay sections with time to spare.`;
      break;
  }

  const guideLinks: { label: string; href: string }[] = [
    { label: "GPA Calculator", href: "/gpa" },
    { label: "Exam PYQ Guide", href: "/blog/engineering-exam-pyq-preparation-guide" },
  ];

  if (semNum <= 2) {
    guideLinks.push({ label: "First-Year Survival Guide", href: "/blog/btech-first-year-survival-guide-srm" });
  } else if (semNum >= 5 && (domain === "programming" || domain === "ai_ml" || domain === "systems_network")) {
    guideLinks.push({ label: "Placements DSA Roadmap", href: "/blog/srm-campus-placement-dsa-and-projects-roadmap" });
  } else {
    guideLinks.push({ label: "Cycle Test 45+/50 Plan", href: "/blog/srm-cycle-test-and-internal-marks-strategy" });
  }

  const highlights: string[] = [];
  const seenTitles = new Set<string>();
  const examSessionsSet = new Set<string>();
  const unitLabelsSet = new Set<string>();
  let notesCount = 0;
  let pyqCount = 0;
  let questionBankCount = 0;

  for (const m of materials) {
    if (m.category === "pyq") pyqCount++;
    else if (m.category === "questions") questionBankCount++;
    else notesCount++;

    const combinedText = `${m.title || ""} ${m.fileName || ""}`.trim();
    if (!combinedText) continue;

    // Extract month + year sessions (e.g. "Nov 2025", "May 2024") or standalone years
    const sessionMatches = combinedText.matchAll(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[\s_-]*(20\d{2})\b/gi);
    let matchedMonthYear = false;
    for (const sm of sessionMatches) {
      matchedMonthYear = true;
      const monthNorm = sm[1].slice(0, 3).replace(/^(.)/, (c) => c.toUpperCase());
      examSessionsSet.add(`${monthNorm} ${sm[2]}`);
    }
    if (!matchedMonthYear && m.category === "pyq") {
      const yearMatches = combinedText.matchAll(/\b(2019|202[0-6])\b/g);
      for (const ym of yearMatches) {
        examSessionsSet.add(ym[1]);
      }
    }

    // Extract unit/module coverage badges from uploaded file names
    const unitMatches = combinedText.matchAll(/\b(?:unit|module)[\s_-]*([1-5])\b/gi);
    for (const um of unitMatches) {
      unitLabelsSet.add(`Unit ${um[1]}`);
    }
    if (/\ball[\s_-]*units\b|\bcomplete\s+notes\b|\bfull\s+notes\b/i.test(combinedText)) {
      unitLabelsSet.add("All Units");
    }
    if (/\bct[\s_-]*[123]\b|\bcycle\s*test/i.test(combinedText)) {
      unitLabelsSet.add("Cycle Test Prep");
    }
    if (/\blab\b|\bviva\b|\brecord\b/i.test(combinedText)) {
      unitLabelsSet.add("Lab & Viva");
    }

    const raw = (m.title || m.fileName || "").trim();
    if (!raw) continue;
    const key = raw.toLowerCase();
    if (seenTitles.has(key)) continue;
    seenTitles.add(key);
    const cat = m.category === "pyq" ? "PYQ" : m.category === "questions" ? "Questions" : "Notes";
    highlights.push(`${cat}: ${raw}`);
  }

  const examSessions = Array.from(examSessionsSet).sort((a, b) => b.localeCompare(a)).slice(0, 8);
  const unitLabels = Array.from(unitLabelsSet).sort().slice(0, 7);
  const topHighlights = highlights.slice(0, 6);

  const summaryParts: string[] = [];
  if (materials.length > 0) {
    const typeCounts: string[] = [];
    if (notesCount > 0) typeCounts.push(`${notesCount} lecture note${notesCount === 1 ? "" : "s"}`);
    if (pyqCount > 0) typeCounts.push(`${pyqCount} question paper${pyqCount === 1 ? "" : "s"}`);
    if (questionBankCount > 0) typeCounts.push(`${questionBankCount} question bank${questionBankCount === 1 ? "" : "s"}`);
    if (typeCounts.length > 0) {
      summaryParts.push(`Includes ${typeCounts.join(", ")} for ${deptName} Semester ${semNum}.`);
    }
    if (examSessions.length > 0) {
      summaryParts.push(`Covers past exam sessions: ${examSessions.join(", ")}.`);
    }
    if (unitLabels.length > 0) {
      summaryParts.push(`Topic coverage spans ${unitLabels.join(", ")}.`);
    }
  } else {
    summaryParts.push(`Repository ready for ${subjectName}${codeText} (${deptName}, Semester ${semNum}) community PDF uploads.`);
  }
  const coverageSummary = summaryParts.join(" ");

  const faqs: SubjectFaqItem[] = [
    {
      question: `What ${subjectName}${codeText} materials are available here?`,
      answer:
        materials.length > 0
          ? `This ${deptCode || deptName} Semester ${semNum} page currently hosts ${materials.length} verified PDFs (${notesCount} notes, ${pyqCount} previous year papers, and ${questionBankCount} key question sets)${examSessions.length > 0 ? `, including ${examSessions.slice(0, 4).join(", ")} exam papers` : ""}.`
          : `Materials for ${subjectName}${codeText} are being added by ${deptCode || deptName} contributors. Students can upload notes or past papers directly above.`,
    },
    {
      question: `How should I revise ${subjectName} for ${deptCode || deptName} Semester ${semNum} exams?`,
      answer: `${focusBody} ${examBody}`,
    },
    {
      question: `Are ${subjectName} notes and PYQs free to download without login?`,
      answer: `Yes, all verified ${subjectName}${codeText} study notes and previous year question papers on Paperino can be viewed and downloaded for ₹0 with no sign-up required.`,
    },
  ];

  return {
    focusHeading,
    focusBody,
    examHeading,
    examBody,
    toolsHeading: "Tools & Study Guides",
    guideLinks,
    highlights: topHighlights,
    examSessions,
    unitLabels,
    coverageSummary,
    faqs,
  };
}
