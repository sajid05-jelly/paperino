export interface BlogArticleSection {
  heading: string;
  paragraphs: string[];
  bullets?: { label: string; detail: string }[];
}

export interface BlogArticleSpec {
  slug: string;
  title: string;
  description: string;
  summary: string;
  date: string;
  readTime: string;
  category: string;
  intro: string;
  sections: BlogArticleSection[];
  keyTakeaway: string;
  relatedLinks: { label: string; href: string }[];
}

export const NEW_BLOG_ARTICLES: Record<string, BlogArticleSpec> = {
  "srm-2021-vs-2026-regulation-guide": {
    slug: "srm-2021-vs-2026-regulation-guide",
    title: "SRM 2021 vs 2026 Regulation: Grading System, Credits, Internal Split & Exam Rules",
    description:
      "Clear breakdown of SRM IST 2021 and 2026 regulation curriculum structure, 10-point relative/absolute grading table, internal vs external mark weightage, and CGPA calculation.",
    summary:
      "Understand how SRM 2021 and 2026 Regulation grading tables, credit weights, internal marks, and pass criteria affect your semester SGPA and overall CGPA.",
    date: "December 8, 2026",
    readTime: "7 min read",
    category: "Regulation Guide",
    intro:
      "Students entering or progressing through B.Tech, M.Tech, MCA, MBA, and Allied Health programs at SRM Institute of Science and Technology frequently run into confusion over how 2021 Regulation and 2026 Regulation subjects are evaluated. Knowing exact grade point cutoffs, internal assessment splits, and credit weighting helps you plan every semester target accurately instead of guessing after results publish.",
    sections: [
      {
        heading: "1. Core Structural Difference Between 2021 and 2026 Regulations",
        paragraphs: [
          "The 2021 Regulation standardized the outcome-based curriculum across SRM campuses with 40–50% continuous internal evaluation depending on theory-only versus joint theory-and-lab (J-component) courses. The 2026 Regulation retains the 10-point letter grade framework while updating foundational courses (such as first-year Python, computational biology, and interdisciplinary electives) and tightening project/practical integration.",
          "Whenever you browse past question papers on Paperino, checking your course code suffix matters: courses ending in T are pure theory, J denotes joint theory-plus-practical courses, L denotes pure lab courses, and P represents project or seminar modules.",
        ],
        bullets: [
          {
            label: "T-Suffix Courses (Theory)",
            detail: "Typically carry 3 to 4 credits with written end-semester examinations paired with Cycle Tests and CLAs.",
          },
          {
            label: "J-Suffix Courses (Joint Theory + Lab)",
            detail: "Combine written cycle tests with continuous lab execution records; both practical performance and theory contribute to internal marks.",
          },
          {
            label: "L-Suffix Courses (Laboratory)",
            detail: "Evaluated primarily on weekly experiment execution, observation notebooks, record verification, and end-semester practical viva.",
          },
        ],
      },
      {
        heading: "2. The 10-Point Grade Scale & Credit Weighting",
        paragraphs: [
          "Across both regulations, SRM calculates Semester Grade Point Average (SGPA) as the sum of (Course Credits x Grade Point) divided by total registered credits for that semester. Grade points run from 10 for O (Outstanding) down to 5 for C, while W, Ab, or I flags non-completion or detention.",
          "A crucial insight many freshmen overlook is that jumping from an A (8 points) to an A+ (9 points) in a 4-credit mathematics or core computing course lifts your SGPA twice as much as the same jump in a 2-credit skill elective.",
        ],
        bullets: [
          {
            label: "O Grade (10 Points) & A+ Grade (9 Points)",
            detail: "Requires disciplined 42+/50 internal marks combined with strong end-semester script structure and full-step derivations.",
          },
          {
            label: "Minimum Pass Requirement",
            detail: "Students must satisfy both internal eligibility and minimum end-semester theory threshold - high internals alone do not compensate for a failing university exam paper.",
          },
        ],
      },
      {
        heading: "3. Using the Right Previous Year Papers Across Regulations",
        paragraphs: [
          "Many core concepts in Calculus, Linear Algebra, Data Structures, Operating Systems, and Database Management Systems remain nearly identical between 2018, 2021, and 2026 regulations, even when the course code changes (for example from 18CSC to 21CSC or 26CSC).",
          "Before revising, compare your official unit-wise syllabus titles against older question papers. Any matching unit from a previous regulation is still valid practice for numericals and 15-mark Part-C design questions.",
        ],
      },
    ],
    keyTakeaway:
      "Track your course codes (T, J, L), verify internal weightage during week one of every semester, and simulate target grades with the Paperino GPA Calculator before finals begin.",
    relatedLinks: [
      { label: "Open GPA & CGPA Calculator", href: "/gpa" },
      { label: "Browse Regulation Materials", href: "/courses" },
    ],
  },

  "srm-cycle-test-and-internal-marks-strategy": {
    slug: "srm-cycle-test-and-internal-marks-strategy",
    title: "How SRM Cycle Tests & Internals Work: Scoring 45+/50 Before End-Sem",
    description:
      "Practical guide to acing CT1, CT2, CLAs, quizzes, and assignments in SRM University so you lock in high internal marks before final semester exams.",
    summary:
      "Break down CT1, CT2, surprise tests, and CLA scoring with realistic weekly habits that help you reach 45+/50 internal marks before finals.",
    date: "December 8, 2026",
    readTime: "6 min read",
    category: "Exam Strategy",
    intro:
      "In SRM engineering and degree courses, half of your final subject score is often decided before you ever walk into the end-semester examination hall. Students who treat Cycle Test 1 casually spend the last three weeks of the semester scrambling to recover lost marks. Locking in 45+ out of 50 in internals gives you a comfortable safety cushion to target A+ or O grades.",
    sections: [
      {
        heading: "1. Why Cycle Test 1 (Unit 1 & Early Unit 2) Is the Easiest Score",
        paragraphs: [
          "CT1 arrives when the syllabus is smallest - usually only one full module and the opening half of module two. Questions are tightly scoped to classroom notes, board derivations, and tutorial numericals.",
          "If you convert CT1 into an easy 90%+ score by reviewing lecture slides for two evenings prior, you build immediate momentum before lab submissions and project deadlines pile up later in the term.",
        ],
      },
      {
        heading: "2. Mastering Cycle Test 2 & Model Exams",
        paragraphs: [
          "CT2 covers denser mid-semester units (Modules 2, 3, and 4) and frequently features analytical or multi-step numerical problems. Unlike CT1, memorizing definitions is rarely enough for CT2.",
        ],
        bullets: [
          {
            label: "Solve Tutorial Sheets Twice",
            detail: "Faculty routinely pick CT2 numerical variants directly from tutorial problem sets with altered constants.",
          },
          {
            label: "Draw Clean Block Diagrams & Flowcharts",
            detail: "In theory-heavy CS and ECE subjects, neatly labeled diagrams earn full step marks even when phrasing is brief.",
          },
          {
            label: "Never Skip Surprise Quizzes or CLAs",
            detail: "Those 5 to 10 continuous assessment marks require minimal preparation time compared to recovering 10 marks on a tough end-semester paper.",
          },
        ],
      },
      {
        heading: "3. Calculating What You Need in End-Semester Exams",
        paragraphs: [
          "Once internal marks publish in Academia before study holidays, convert your target grade threshold cleanly: with 45/50 internals, scoring 75–80/100 (converted to 37.5–40/50) puts your total firmly in the A+ or O bracket, whereas sitting at 30/50 internals requires near-perfect execution in finals.",
        ],
      },
    ],
    keyTakeaway:
      "Treat Cycle Test 1 and CLAs as non-negotiable free points - securing 45/50 internals makes an A+ or O grade realistic with calm, focused end-semester revision.",
    relatedLinks: [
      { label: "Check PYQ Question Predictor", href: "/pyq" },
      { label: "Read 9+ CGPA Strategy Guide", href: "/blog/how-to-score-9-cgpa-in-srm" },
    ],
  },

  "srm-attendance-75-percent-policy-calculator-guide": {
    slug: "srm-attendance-75-percent-policy-calculator-guide",
    title: "SRM 75% Attendance Rule Explained: Safe Bunks, Detention Limits & Recovery",
    description:
      "Complete guide to SRM University's 75% per-subject attendance rule, how condonation and OD work, and how to recover safely if a subject drops below threshold.",
    summary:
      "Avoid semester detention by understanding subject-wise 75% tracking, how many hours you can miss safely, and what to do if your percentage drops.",
    date: "December 8, 2026",
    readTime: "6 min read",
    category: "Campus Guide",
    intro:
      "Every semester at SRM, dozens of capable students run into last-minute detention stress - not because their overall average attendance was low, but because a single 2-credit or lab subject slipped to 71% or 73%. Unlike schools that only check total semester attendance, SRM enforces minimum attendance independently for every course.",
    sections: [
      {
        heading: "1. Subject-Wise Percentage vs Overall Average",
        paragraphs: [
          "The most common trap on the student portal is trusting the combined attendance percentage shown at the top. Each subject (theory, joint J-component, and lab) tracks its own held hours versus attended hours.",
          "In a 2-credit course that meets only twice a week (~28–30 hours in an entire semester), missing just 8 hours puts you below 75%. In contrast, a 4-credit course (~55–60 hours) gives roughly 14–15 allowed absences across the semester.",
        ],
        bullets: [
          {
            label: "Always Track Per-Subject Margin",
            detail: "Never assume a 85% overall figure protects a single lab where you missed 3 afternoon sessions.",
          },
          {
            label: "Use Paperino Attendance Calculator Early",
            detail: "Enter hours conducted and attended each Friday to see the exact number of classes you must attend consecutively to cross 75%.",
          },
        ],
      },
      {
        heading: "2. Medical Condonation, OD & Grace Thresholds",
        paragraphs: [
          "For official hackathons, NSS/NCC activities, or technical events, ensure your On-Duty (OD) form is signed by your faculty advisor and submitted within the department deadline - retroactive OD claims weeks later are routinely rejected.",
          "Medical leave typically applies only to documented emergencies with hospital records and rarely rescues routine casual absences below 65%.",
        ],
      },
      {
        heading: "3. Fast Recovery Math When You Fall to 68–72%",
        paragraphs: [
          "Do not skip additional classes assuming a subject is already lost. Because total remaining semester hours are finite, attending every single remaining lecture in weeks 9–14 mathematically pulls a 69% subject back over 75% in most 3-credit and 4-credit courses.",
        ],
      },
    ],
    keyTakeaway:
      "Check attendance per subject every week rather than relying on the overall summary, and never miss low-hour lab or 2-credit sessions unnecessarily.",
    relatedLinks: [
      { label: "Use Paperino Attendance Calculator", href: "/attendance-mafia" },
      { label: "Open GPA Calculator", href: "/gpa" },
    ],
  },

  "srm-lab-exams-viva-record-preparation-guide": {
    slug: "srm-lab-exams-viva-record-preparation-guide",
    title: "Ace SRM Practical Labs & Viva Exams: Record, Execution & Question Checklist",
    description:
      "Step-by-step preparation checklist for SRM University university practical exams, record certification, code debugging, circuit verification, and viva questions.",
    summary:
      "Prepare effectively for SRM lab assessments and final practical examinations with a clear plan for record completion, dry-run execution, and viva answers.",
    date: "December 8, 2026",
    readTime: "7 min read",
    category: "Practical Exams",
    intro:
      "Laboratory and practical-integrated courses carry easy high grades if handled systematically - yet rushing to write 10 records the night before certification leaves zero time to practice actual program execution or viva reasoning. Here is how to prepare for programming, electronics, and core engineering labs at SRM cleanly.",
    sections: [
      {
        heading: "1. Getting Observation & Record Signatures Done Early",
        paragraphs: [
          "Never accumulate unsigned experiments until the final week. Complete each week's observation table, graph, or output screenshot in the lab itself so certification happens smoothly without waiting in queues before model practicals.",
        ],
      },
      {
        heading: "2. Handling Coding & Engineering Model Practicals",
        paragraphs: [
          "During the 90-to-120-minute practical exam, examiners grade both your algorithmic logic and clean edge-case handling - not just whether a hardcoded test case prints output.",
        ],
        bullets: [
          {
            label: "Master 10–12 Core Lab Programs Instead of Cramming Syntax",
            detail: "Practice writing input parsing, boundary checks, and main function flow from scratch without relying on copy-paste.",
          },
          {
            label: "Understand Hardware Pinouts & Error Sources",
            detail: "For ECE, EEE, Physics, or Chemistry labs, know why readings drift (zero error, parallax, loose breadboard ground) and unit conversions.",
          },
          {
            label: "Keep Sample Input & Expected Output Ready",
            detail: "Verify edge inputs (0, empty array, single node, negative values) before calling the faculty evaluator to your desk.",
          },
        ],
      },
      {
        heading: "3. Cracking the 5-Minute Viva Voce",
        paragraphs: [
          "Viva questions rarely require long textbook essays. Examiners want to verify that you genuinely wrote or executed the experiment yourself.",
          "Review: (1) Why this data structure/circuit/reagent was chosen over an alternative, (2) time/space complexity or governing formula, and (3) one real-world application of the experiment.",
        ],
      },
    ],
    keyTakeaway:
      "Stay current on weekly observation signatures and focus your final lab prep on executing the core 10 experiments cleanly and explaining why your approach works in viva.",
    relatedLinks: [
      { label: "Find Lab Manuals & Notes", href: "/courses" },
      { label: "Exam Emergency Quick Prep", href: "/exam-emergency" },
    ],
  },

  "btech-first-year-survival-guide-srm": {
    slug: "btech-first-year-survival-guide-srm",
    title: "First-Year B.Tech Survival Guide at SRM: Sem 1 & 2 Academic Playbook",
    description:
      "Practical advice for SRM University first-year students covering Engineering Mathematics, Physics, Chemistry, C/Python programming, and building early habits.",
    summary:
      "Navigate Semester 1 and 2 core subjects - Calculus, Physics, Chemistry, and Programming - with smart note-taking, PYQ practice, and GPA habits from Day 1.",
    date: "December 8, 2026",
    readTime: "8 min read",
    category: "Freshman Guide",
    intro:
      "The transition from Class 12 board exams to first-year B.Tech at SRM can feel surprisingly fast. Within twelve weeks you cover multi-variable calculus, differential equations, quantum physics or semiconductor theory, engineering graphics, and C or Python programming - alongside clubs, hostels, and new friends. Getting your academic rhythm right in Semesters 1 and 2 creates a high CGPA foundation that carries through placements.",
    sections: [
      {
        heading: "1. Why Sem 1 & Sem 2 Matter More Than Seniors Sometimes Admit",
        paragraphs: [
          "Once you reach Semester 5 and 6, total accumulated credits make it slow to pull up a low CGPA (jumping from 7.4 to 8.2 in third year is tough math). Scoring 8.8–9.3+ in your first two semesters gives you flexibility later when focusing on internships and hackathons.",
        ],
      },
      {
        heading: "2. Tackling Core Freshman Subjects Smartly",
        paragraphs: [
          "Each first-year subject rewards a slightly different study method rather than passive textbook reading.",
        ],
        bullets: [
          {
            label: "Calculus, Linear Algebra & Transforms",
            detail: "Work out 6–8 diverse problems per theorem (eigenvalues, double integrals, Laplace transforms) instead of reading solved examples passively.",
          },
          {
            label: "Engineering Physics & Chemistry",
            detail: "Memorize neat diagrams (lasers, optical fibers, electrochemical cells) alongside standard formula units and 12–15 mark structured answers.",
          },
          {
            label: "Programming in C & Python",
            detail: "Type and trace loops, pointers, arrays, functions, and file handling on your laptop - dry-running code on paper becomes crucial for written Cycle Tests.",
          },
        ],
      },
      {
        heading: "3. Using Paperino Without Getting Overwhelmed",
        paragraphs: [
          "Start by downloading unit notes and past question papers for your exact semester subjects on Paperino one week before each Cycle Test. Comparing two previous papers shows immediately which derivations and 8-mark problems repeat every year.",
        ],
      },
    ],
    keyTakeaway:
      "Build a high CGPA cushion during Semesters 1 and 2 by solving past math numericals by hand and running every C/Python lab program yourself.",
    relatedLinks: [
      { label: "Explore Sem 1 & 2 Subjects", href: "/courses" },
      { label: "Browse Engineering PYQ Guide", href: "/blog/engineering-exam-pyq-preparation-guide" },
    ],
  },

  "srm-campus-placement-dsa-and-projects-roadmap": {
    slug: "srm-campus-placement-dsa-and-projects-roadmap",
    title: "SRM Campus Placements Roadmap: DSA, Core CS, Projects & ATS Resume Plan",
    description:
      "Semester-by-semester placement preparation roadmap for SRM students: DSA patterns, DBMS/OS/CN core prep, full-stack & AI projects, GitHub quality, and ATS checks.",
    summary:
      "A clear semester-wise placement preparation plan covering DSA coding rounds, OS/DBMS/CN fundamentals, real-world GitHub projects, and ATS resume readiness.",
    date: "December 8, 2026",
    readTime: "9 min read",
    category: "Career & Placements",
    intro:
      "By the time placement drives begin in Semester 7 at SRM University, recruiting companies - from mass recruiters to product-based Super Dream offers - filter candidates through three consistent stages: CGPA cutoffs and resume shortlisting, online coding and aptitude rounds, and technical interviews testing real project depth plus core fundamentals.",
    sections: [
      {
        heading: "1. Online Assessment & DSA Fundamentals (Semesters 3 to 5)",
        paragraphs: [
          "You do not need 1,000 obscure competitive programming problems to clear college placement OAs. Consistency on core problem patterns is far more effective.",
        ],
        bullets: [
          {
            label: "Core Data Structures Priority",
            detail: "Arrays, Strings, HashMaps, Two Pointers, Sliding Window, Linked Lists, Stacks/Queues, Trees (BFS/DFS), Binary Search, and introductory Dynamic Programming.",
          },
          {
            label: "SQL & Aptitude Speed",
            detail: "Practice SQL joins, group-by aggregations, and 30-minute timed quantitative aptitude - many product and fintech OAs eliminate strong coders via SQL/MCQs.",
          },
        ],
      },
      {
        heading: "2. Core CS Subjects Technical Rounds Love",
        paragraphs: [
          "Interviewers expect you to explain fundamentals clearly beyond textbook definitions:",
          "Focus on DBMS (Normalization 1NF–BCNF, Indexing, ACID properties, Transactions), Operating Systems (Processes vs Threads, Deadlocks, Virtual Memory, CPU Scheduling), Computer Networks (TCP vs UDP, HTTP/HTTPS handshake, DNS, Subnetting), and OOPS (Polymorphism, Inheritance, Interfaces with clean examples).",
        ],
      },
      {
        heading: "3. Real Deployed Projects & ATS Resume Readiness (Semesters 5 to 7)",
        paragraphs: [
          "Cloning generic to-do apps or weather widgets blends into thousands of identical resumes. Build 2 to 3 deployed full-stack or AI-integrated projects that solve real problems, document architecture in clean GitHub READMEs, and verify formatting against recruiter parsers before applying.",
        ],
      },
    ],
    keyTakeaway:
      "Combine strong CGPA, 150–200 pattern-based DSA problems, clean DBMS/OS/CN clarity, and 2 live GitHub projects verified with an ATS check before Semester 7 begins.",
    relatedLinks: [
      { label: "Check Resume with ATS Analyzer", href: "/ats" },
      { label: "Analyze GitHub Profile", href: "/github-intelligence" },
    ],
  },
};

export const ALL_BLOG_POSTS_META = [
  {
    slug: "paperino-srm-study-hub",
    title: "Paperino: SRM Study Hub & Academic Platform for Notes, PYQs, and Smarter Learning",
    summary: "Discover how Paperino helps SRM students with semester-wise notes, previous year question papers, AI study tools, and GPA calculators.",
    date: "October 10, 2026",
    readTime: "6 min read",
    category: "Platform Guide",
  },
  {
    slug: "how-to-score-9-cgpa-in-srm",
    title: "How to Score 9+ CGPA in SRM University: Proven Semester Study Strategies",
    summary: "A practical roadmap for engineering students to master internal assessments, semester exams, credit weightage, and high-scoring study habits.",
    date: "November 25, 2026",
    readTime: "8 min read",
    category: "Academic Success",
  },
  {
    slug: "engineering-exam-pyq-preparation-guide",
    title: "The Ultimate Guide to Engineering Exam Preparation: Why PYQs Are Your Secret Weapon",
    summary: "Learn how analyzing previous year question papers helps predict repeated exam patterns, optimize revision time, and score top grades.",
    date: "November 25, 2026",
    readTime: "7 min read",
    category: "Exam Strategy",
  },
  {
    slug: "mastering-ats-resumes-for-campus-placements",
    title: "Mastering ATS Resumes for College Campus Placements & Tech Internships",
    summary: "Step-by-step techniques to format engineering resumes, incorporate keyword density, beat Applicant Tracking Systems, and land interview calls.",
    date: "November 25, 2026",
    readTime: "7 min read",
    category: "Career & Placements",
  },
  ...Object.values(NEW_BLOG_ARTICLES).map((a) => ({
    slug: a.slug,
    title: a.title,
    summary: a.summary,
    date: a.date,
    readTime: a.readTime,
    category: a.category,
  })),
];
