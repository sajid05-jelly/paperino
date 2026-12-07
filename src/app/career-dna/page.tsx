"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { db, auth } from "@/lib/firebase";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { useToast } from "@/components/Toast";
import {
  GraduationCap, Briefcase, Award, Code, CheckCircle, AlertTriangle, HelpCircle,
  TrendingUp, RefreshCw, Layers, Send, Upload, Trash2, ArrowRight,
  Shield, Bell, BrainCircuit, Globe, Edit2, CheckSquare, Square, User, X, ExternalLink, Lock
} from "lucide-react";
import dynamic from "next/dynamic";
import { CareerDnaProfile, CareerOpportunity } from "@/types/careerDna";
import { ensureDirectApplyUrl } from "@/services/internshipService";
import GitHubIntelligence from "@/components/GitHubIntelligence";
import Icon3D from "@/components/Icon3D";

const AmbientOrbs = dynamic(() => import("@/components/AmbientOrbs"), { ssr: false });

export default function CareerDnaPage() {
  const { user, loading: authLoading, isAdmin, plan, canAccess } = useAuth();
  const { showToast } = useToast();
  const isAllowed = isAdmin || canAccess("careerDna");

  const [profile, setProfile] = useState<CareerDnaProfile | null>(null);
  const [analysis, setAnalysis] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [careerDnaEnabled, setCareerDnaEnabled] = useState(true);
  const [analysing, setAnalysing] = useState(false);
  const [activeStep, setActiveStep] = useState(1);
  const [activeFilter, setActiveFilter] = useState<"All" | "High Match" | "Medium Match" | "Stretch Opportunity">("All");
  const [visibleCount, setVisibleCount] = useState(6);
  const [selectedEligibleMat, setSelectedEligibleMat] = useState<CareerOpportunity | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    fullName: "",
    college: "",
    department: "",
    currentYear: 1,
    graduationYear: new Date().getFullYear() + 3,
    dreamRole: "",
    goal: "internship" as const,
    preferredLocation: "",
    cgpa: 8.0,
    tenthPercentage: 90,
    twelfthPercentage: 90,
    activeBacklogs: 0,
    languages: [] as string[],
    languagesKnown: [] as string[],
    frameworks: [] as string[],
    tools: [] as string[],
    certifications: [] as string[],
    projects: [] as string[],
    github: "",
    linkedin: "",
    portfolio: "",
    resumeText: "",
  });

  const [langInput, setLangInput] = useState("");
  const [spokenInput, setSpokenInput] = useState("");
  const [frameworkInput, setFrameworkInput] = useState("");
  const [toolInput, setToolInput] = useState("");
  const [certInput, setCertInput] = useState("");
  const [projectInput, setProjectInput] = useState("");

  const [uploadingResume, setUploadingResume] = useState(false);

  const [activeDropdown, setActiveDropdown] = useState<"languages" | "languagesKnown" | "frameworks" | "tools" | "certifications" | null>(null);
  const [langSearch, setLangSearch] = useState("");
  const [spokenSearch, setSpokenSearch] = useState("");
  const [frameworkSearch, setFrameworkSearch] = useState("");
  const [toolSearch, setToolSearch] = useState("");
  const [certSearch, setCertSearch] = useState("");

  const PREDEFINED_LANGUAGES = [
    "C", "C++", "Java", "Python", "JavaScript", "TypeScript", "Go", "Rust", "Swift", "Kotlin", "PHP", "Ruby", "R", "MATLAB", "Dart", "Scala", "Perl", "Lua", "Shell", "SQL", "NoSQL"
  ];
  const PREDEFINED_SPOKEN_LANGUAGES = [
    "English", "Tamil", "Hindi", "Arabic", "Telugu", "Malayalam", "Kannada", "French", "German", "Spanish", "Japanese", "Mandarin", "Russian", "Portuguese", "Korean", "Italian"
  ];
  const PREDEFINED_FRAMEWORKS = [
    "React", "Next.js", "Vue.js", "Angular", "Svelte", "Node.js", "Express.js", "NestJS", "Django", "Flask", "FastAPI", "Spring Boot", "Laravel", "ASP.NET", "Flutter", "React Native", "TensorFlow", "PyTorch", "Bootstrap", "Tailwind CSS"
  ];
  const PREDEFINED_TOOLS = [
    "Git", "GitHub", "GitLab", "Bitbucket", "Docker", "Kubernetes", "Firebase", "Supabase", "MongoDB", "MySQL", "PostgreSQL", "Redis", "Vercel", "Netlify", "Render", "AWS", "Azure", "Google Cloud", "Linux", "Postman", "VS Code", "Android Studio", "IntelliJ IDEA", "Figma", "Jira", "Notion", "NPM", "Yarn", "pnpm"
  ];
  const PREDEFINED_CERTS = [
    "AWS Cloud Practitioner", "AWS Solutions Architect", "Microsoft Azure Fundamentals", "Google Cloud Associate", "Oracle Java", "Cisco CCNA", "Red Hat RHCSA", "Salesforce Administrator", "TensorFlow Developer"
  ];

  const toProperCase = (str: string) => {
    if (!str) return "";
    return str
      .split(/\s+/)
      .map(word => {
        if (!word) return "";
        return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
      })
      .join(" ");
  };

  const formatSerial = (num: number) => {
    return num >= 1 && num <= 9 ? `0${num}` : `${num}`;
  };

  const sanitizeStr = (val: any) => {
    if (val === null || val === undefined) return "";
    const s = String(val).trim();
    return s.toLowerCase() === "null" ? "" : s;
  };

  // Check if Career DNA is enabled in feature flags
  useEffect(() => {
    let isMounted = true;
    const checkFeatureFlag = async () => {
      try {
        const res = await fetch("/api/config/features");
        if (res.ok) {
          const json = await res.json();
          if (isMounted && json?.features?.careerDnaEnabled !== undefined) {
            setCareerDnaEnabled(json.features.careerDnaEnabled);
          }
        }
      } catch (err: any) {
        console.warn("[Career DNA] Feature flag notice:", err?.message || err);
      }
    };
    checkFeatureFlag();
    return () => {
      isMounted = false;
    };
  }, []);

  // AI analysis fetcher
  const triggerAnalysis = async (profileData = formData, forceSync = false, silent = false) => {
    setAnalysing(true);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 25000); // 25s client-side timeout

    try {
      const idToken = await auth.currentUser?.getIdToken();
      if (!idToken) throw new Error("Please sign in to run Internship DNA analysis.");

      const res = await fetch("/api/career-dna", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${idToken}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ profile: profileData, forceSync }),
        signal: controller.signal
      });

      let data: any = {};
      try {
        data = await res.json();
      } catch (parseErr) {
        throw new Error("Unable to parse server response. Please try again.");
      }

      if (!res.ok) throw new Error(data.error || "Analysis failed. Please try again.");

      setProfile(profileData as CareerDnaProfile);
      setAnalysis(data);
      setIsEditing(false);
      setVisibleCount(6);
      if (!silent) {
        showToast("Internship DNA & Verified Opportunities updated!", "success");
      }
    } catch (err: any) {
      console.error(err);
      if (!silent) {
        if (err.name === 'AbortError') {
          showToast("Sync request timed out. Please check your connection and try again.", "error");
        } else {
          showToast(err.message || "AI Analysis failed", "error");
        }
      }
    } finally {
      clearTimeout(timeoutId);
      setAnalysing(false);
    }
  };

  // Load user profile & saved analysis on mount
  useEffect(() => {
    if (!user) return;

    const loadData = async () => {
      try {
        const dnaDoc = await getDoc(doc(db, "career_dna", user.uid));
        if (dnaDoc.exists()) {
          const data = dnaDoc.data();
          setProfile(data.profile as CareerDnaProfile);
          setAnalysis(data.analysis);
          const loadedFormData = {
            fullName: toProperCase(sanitizeStr(data.profile.fullName)),
            college: sanitizeStr(data.profile.college),
            department: sanitizeStr(data.profile.department),
            currentYear: Number(data.profile.currentYear) || 1,
            graduationYear: Number(data.profile.graduationYear) || (new Date().getFullYear() + 3),
            dreamRole: sanitizeStr(data.profile.dreamRole),
            goal: data.profile.goal || "internship",
            preferredLocation: sanitizeStr(data.profile.preferredLocation),
            cgpa: Number(data.profile.cgpa) || 8.0,
            tenthPercentage: Number(data.profile.tenthPercentage) || 90,
            twelfthPercentage: Number(data.profile.twelfthPercentage) || 90,
            activeBacklogs: Number(data.profile.activeBacklogs) || 0,
            languages: data.profile.languages || [],
            languagesKnown: data.profile.languagesKnown || [],
            frameworks: data.profile.frameworks || [],
            tools: data.profile.tools || [],
            certifications: data.profile.certifications || [],
            projects: data.profile.projects || [],
            github: sanitizeStr(data.profile.github),
            linkedin: sanitizeStr(data.profile.linkedin),
            portfolio: sanitizeStr(data.profile.portfolio),
            resumeText: sanitizeStr(data.profile.resumeText),
          };
          setFormData(loadedFormData);

          // If opportunities are missing in saved analysis, auto-fetch silently so user immediately gets verified internships!
          if (!data.analysis?.opportunities || data.analysis.opportunities.length === 0) {
            triggerAnalysis(loadedFormData, false, true);
          }
        }
      } catch (err: any) {
        console.warn("[Career DNA] Error loading saved profile:", err?.message || err);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [user]);

  // Dynamic Live Update Career Progress calculation
  const progressMetrics = useMemo(() => {
    const checklist = [
      { label: "Resume Uploaded", checked: !!formData.resumeText, value: 20, missingMsg: "Upload a resume for better AI recommendations." },
      { label: "LinkedIn Added", checked: !!formData.linkedin && formData.linkedin.startsWith("http"), value: 15, missingMsg: "Improve your LinkedIn profile." },
      { label: "GitHub Added", checked: !!formData.github && formData.github.startsWith("http"), value: 15, missingMsg: "Upload your GitHub profile." },
      { label: "Portfolio Website Added", checked: !!formData.portfolio && formData.portfolio.startsWith("http"), value: 15, missingMsg: "Build a portfolio website." },
      { label: "Skills Added", checked: (formData.languages.length + formData.frameworks.length + formData.tools.length) > 0, value: 15, missingMsg: "Add programming languages, frameworks, or tools." },
      { label: "Projects Added", checked: formData.projects.length > 0, value: 10, missingMsg: "Complete more technical projects." },
      { label: "Certifications Added", checked: formData.certifications.length > 0, value: 10, missingMsg: "Add professional certifications." },
    ];

    const totalPercentage = checklist.reduce((acc, item) => acc + (item.checked ? item.value : 0), 0);
    const missingItems = checklist.filter(item => !item.checked);
    const estimatedImprovement = missingItems.reduce((acc, item) => acc + item.value, 0);

    return {
      percentage: totalPercentage,
      checklist,
      missingItems,
      estimatedImprovement,
      suggestions: missingItems.map(item => item.missingMsg)
    };
  }, [formData]);

  // Skill parser from resume text
  const extractSkillsFromText = (text: string) => {
    const lowerText = text.toLowerCase();
    const parsedLangs: string[] = [];
    const parsedFrameworks: string[] = [];
    const parsedTools: string[] = [];

    const KNOWN_LANGS = ["javascript", "typescript", "python", "java", "c\\+\\+", "c#", "ruby", "golang", "rust", "php", "swift", "kotlin", "sql", "html", "css"];
    const KNOWN_FRAMEWORKS = ["react", "angular", "vue", "next\\.js", "nuxt", "svelte", "django", "flask", "spring", "express", "nest", "laravel", "rails", "fastapi"];
    const KNOWN_TOOLS = ["git", "github", "docker", "kubernetes", "aws", "gcp", "azure", "firebase", "vercel", "netlify", "jenkins", "jira", "figma", "postman"];

    KNOWN_LANGS.forEach(l => {
      const regex = new RegExp(`\\b${l}\\b`, "i");
      if (regex.test(lowerText)) parsedLangs.push(l.replace("\\+", "+"));
    });
    KNOWN_FRAMEWORKS.forEach(f => {
      const regex = new RegExp(`\\b${f}\\b`, "i");
      if (regex.test(lowerText)) parsedFrameworks.push(f.replace("\\.", "."));
    });
    KNOWN_TOOLS.forEach(t => {
      const regex = new RegExp(`\\b${t}\\b`, "i");
      if (regex.test(lowerText)) parsedTools.push(t);
    });

    setFormData(prev => ({
      ...prev,
      languages: Array.from(new Set([...prev.languages, ...parsedLangs])),
      frameworks: Array.from(new Set([...prev.frameworks, ...parsedFrameworks])),
      tools: Array.from(new Set([...prev.tools, ...parsedTools])),
    }));
  };

  // Resume Upload & Auto Parse
  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".pdf") && !file.name.toLowerCase().endsWith(".docx")) {
      showToast("Only PDF or DOCX files are allowed", "error");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showToast("File size exceeds 5MB", "error");
      return;
    }

    setUploadingResume(true);
    showToast("Parsing resume text using ATS engine...", "info");

    try {
      const idToken = await auth.currentUser?.getIdToken();
      if (!idToken) throw new Error("Authentication failed");

      const fd = new FormData();
      fd.append("file", file);

      const res = await fetch("/api/ats", {
        method: "POST",
        headers: { "Authorization": `Bearer ${idToken}` },
        body: fd
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to extract text from resume");
      }

      showToast("ATS extraction complete. Running deep semantic AI parsing...", "info");

      // Phase 2: Call AI Career DNA parser
      const aiRes = await fetch("/api/ats", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${idToken}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          text: data.text,
          mode: "dna",
          role: formData.dreamRole || "Software Engineer"
        })
      });

      const aiData = await aiRes.json();
      if (!aiRes.ok) {
        throw new Error(aiData.error || "AI failed to analyze resume context");
      }

      // Map structured AI data to form pickers
      setFormData(prev => ({
        ...prev,
        fullName: aiData.name && aiData.name !== "string" ? toProperCase(aiData.name) : prev.fullName,
        college: aiData.college && aiData.college !== "string" ? aiData.college : prev.college,
        department: aiData.department && aiData.department !== "string" ? aiData.department : prev.department,
        graduationYear: Number(aiData.graduationYear) || prev.graduationYear,
        cgpa: Number(aiData.cgpa) || prev.cgpa,
        github: aiData.github && aiData.github !== "string" && aiData.github.startsWith("http") ? aiData.github : prev.github,
        linkedin: aiData.linkedin && aiData.linkedin !== "string" && aiData.linkedin.startsWith("http") ? aiData.linkedin : prev.linkedin,
        portfolio: aiData.portfolio && aiData.portfolio !== "string" && aiData.portfolio.startsWith("http") ? aiData.portfolio : prev.portfolio,
        languages: Array.from(new Set([...prev.languages, ...(aiData.languages || []).map((s: string) => toProperCase(s))])),
        languagesKnown: Array.from(new Set([...prev.languagesKnown, ...(aiData.languagesKnown || []).map((s: string) => toProperCase(s))])),
        frameworks: Array.from(new Set([...prev.frameworks, ...(aiData.frameworks || []).map((s: string) => toProperCase(s))])),
        tools: Array.from(new Set([...prev.tools, ...(aiData.tools || []).map((s: string) => toProperCase(s))])),
        certifications: Array.from(new Set([...prev.certifications, ...(aiData.certifications || []).map((s: string) => toProperCase(s))])),
        projects: Array.from(new Set([...prev.projects, ...(aiData.projects || []).map((s: string) => toProperCase(s))])),
        resumeText: data.text
      }));

      showToast("Resume analyzed! All profile fields and skill pickers populated.", "success");
    } catch (err: any) {
      console.error(err);
      showToast(err.message || "Failed to parse resume file", "error");
    } finally {
      setUploadingResume(false);
    }
  };



  const validateForm = () => {
    if (!formData.fullName.trim()) {
      showToast("Please complete the required fields before analyzing your Internship DNA.", "error");
      setActiveStep(1);
      setTimeout(() => {
        const el = document.getElementById("fullName");
        el?.scrollIntoView({ behavior: "smooth", block: "center" });
        el?.focus();
      }, 100);
      return false;
    }
    if (!formData.college.trim()) {
      showToast("Please complete the required fields before analyzing your Internship DNA.", "error");
      setActiveStep(1);
      setTimeout(() => {
        const el = document.getElementById("college");
        el?.scrollIntoView({ behavior: "smooth", block: "center" });
        el?.focus();
      }, 100);
      return false;
    }
    if (!formData.department.trim()) {
      showToast("Please complete the required fields before analyzing your Internship DNA.", "error");
      setActiveStep(1);
      setTimeout(() => {
        const el = document.getElementById("department");
        el?.scrollIntoView({ behavior: "smooth", block: "center" });
        el?.focus();
      }, 100);
      return false;
    }
    if (!formData.dreamRole.trim()) {
      showToast("Please complete the required fields before analyzing your Internship DNA.", "error");
      setActiveStep(2);
      setTimeout(() => {
        const el = document.getElementById("dreamRole");
        el?.scrollIntoView({ behavior: "smooth", block: "center" });
        el?.focus();
      }, 100);
      return false;
    }
    if (!formData.goal) {
      showToast("Please complete the required fields before analyzing your Internship DNA.", "error");
      setActiveStep(2);
      setTimeout(() => {
        const el = document.getElementById("careerGoal");
        el?.scrollIntoView({ behavior: "smooth", block: "center" });
        el?.focus();
      }, 100);
      return false;
    }
    if (formData.cgpa <= 0 || formData.cgpa > 10) {
      showToast("Please complete the required fields before analyzing your Internship DNA.", "error");
      setActiveStep(3);
      setTimeout(() => {
        const el = document.getElementById("cgpa");
        el?.scrollIntoView({ behavior: "smooth", block: "center" });
        el?.focus();
      }, 100);
      return false;
    }
    if (formData.languages.length === 0 && formData.frameworks.length === 0 && formData.tools.length === 0) {
      showToast("Please complete the required fields before analyzing your Internship DNA.", "error");
      setActiveStep(4);
      setTimeout(() => {
        const el = document.getElementById("skillsSection");
        el?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 100);
      return false;
    }
    return true;
  };

  const handleContinue = () => {
    if (activeStep === 1) {
      if (!formData.fullName.trim()) {
        showToast("Full Name is required", "error");
        return;
      }
      if (!formData.college.trim()) {
        showToast("College Name is required", "error");
        return;
      }
      if (!formData.department.trim()) {
        showToast("Department is required", "error");
        return;
      }
    } else if (activeStep === 2) {
      if (!formData.dreamRole.trim()) {
        showToast("Dream Role is required", "error");
        return;
      }
    } else if (activeStep === 3) {
      if (formData.cgpa <= 0 || formData.cgpa > 10) {
        showToast("Please enter a valid CGPA between 0 and 10", "error");
        return;
      }
      if (formData.tenthPercentage <= 0 || formData.tenthPercentage > 100) {
        showToast("Please enter a valid 10th Percentage", "error");
        return;
      }
      if (formData.twelfthPercentage <= 0 || formData.twelfthPercentage > 100) {
        showToast("Please enter a valid 12th Percentage", "error");
        return;
      }
    }
    setActiveStep(prev => prev + 1);
  };

  // Submit Profile Form
  const handleSubmit = async (e?: React.FormEvent) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!validateForm()) return;
    await triggerAnalysis();
  };

  if (authLoading || (loading && user) || !user) {
    return (
      <div className="min-h-[85vh] flex flex-col items-center justify-center p-6 bg-[#05030a] text-white relative py-16">
        <AmbientOrbs />
        <div className="max-w-4xl w-full relative z-10 space-y-8">
          <div className="liquid-glass p-8 max-w-xl mx-auto text-center rounded-[2.5rem] border border-white/10 bg-[#0f0a1a]/60 backdrop-blur-2xl shadow-2xl">
            <BrainCircuit size={48} className="text-purple-400 mx-auto mb-5" />
            <h1 className="text-3xl font-bold text-white mb-3">AI Internship DNA &amp; Career Readiness</h1>
            <p className="text-gray-300 mb-6 text-sm leading-relaxed">
              Paperino Internship DNA analyzes your programming languages, frameworks, projects, CGPA, resume, and public GitHub profile to calculate your internship readiness score and tailored skill roadmap.
            </p>
            {authLoading || (loading && user) ? (
              <div className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full bg-purple-500/15 border border-purple-500/30 text-purple-200 text-xs font-semibold">
                <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-purple-400" />
                <span>Checking session...</span>
              </div>
            ) : (
              <Link href="/login" className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-purple-500 to-fuchsia-500 text-white font-semibold hover:shadow-[0_0_20px_rgba(139,92,246,0.5)] transition-all">
                Login / Signup <ArrowRight size={18} />
              </Link>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="p-6 rounded-2xl bg-white/[0.03] border border-white/10">
              <Code className="w-6 h-6 text-purple-400 mb-3" />
              <h2 className="text-base font-bold text-white mb-2">Skill &amp; Stack Profiling</h2>
              <p className="text-xs text-gray-400 leading-relaxed">
                Maps your languages, frameworks, developer tools, and academic coursework against current software engineering internship tracks.
              </p>
            </div>
            <div className="p-6 rounded-2xl bg-white/[0.03] border border-white/10">
              <Briefcase className="w-6 h-6 text-fuchsia-400 mb-3" />
              <h2 className="text-base font-bold text-white mb-2">Role &amp; Opportunity Matching</h2>
              <p className="text-xs text-gray-400 leading-relaxed">
                Identifies high-match, medium-match, and stretch internship roles along with concrete skill gaps to bridge before placements.
              </p>
            </div>
            <div className="p-6 rounded-2xl bg-white/[0.03] border border-white/10">
              <Award className="w-6 h-6 text-cyan-400 mb-3" />
              <h2 className="text-base font-bold text-white mb-2">GitHub &amp; Resume Evidence</h2>
              <p className="text-xs text-gray-400 leading-relaxed">
                Combines resume parsing with GitHub Intelligence metrics so your readiness rating reflects verified engineering depth.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!careerDnaEnabled && !isAdmin) {
    return (
      <div className="min-h-[85vh] flex flex-col items-center justify-center text-center p-6 bg-[#05030a] text-white relative">
        <AmbientOrbs />
        <div className="liquid-glass p-8 max-w-xl rounded-[2.5rem] border border-purple-500/20 bg-[#0f0a1a]/60 backdrop-blur-2xl relative z-10 shadow-2xl space-y-6">
          <BrainCircuit size={56} className="text-purple-400 mx-auto animate-pulse" />
          <h2 className="text-2xl font-extrabold text-white">Internship DNA 2.0</h2>
          <p className="text-sm text-gray-300">Internship DNA is temporarily paused for maintenance. Please check back shortly.</p>
          <Link href="/courses" className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white/5 border border-white/10 text-gray-200 hover:bg-white/10 text-sm font-medium">
            Browse Study Materials <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    );
  }

  const filteredOpportunities = analysis?.opportunities?.filter((opp: CareerOpportunity) => {
    if (activeFilter === "All") return true;
    return opp.matchLevel === activeFilter;
  }) || [];

  return (
    <div className="flex flex-col items-center w-full max-w-7xl mx-auto px-4 sm:px-6 py-12 relative min-h-screen text-white">
      {/* ── JSON-LD STRUCTURED DATA FOR SEO ── */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "WebApplication",
                "@id": "https://www.paperino.site/career-dna#webapp",
                "name": "Paperino Internship DNA",
                "url": "https://www.paperino.site/career-dna",
                "applicationCategory": "EducationalApplication",
                "operatingSystem": "All",
                "description":
                  "Build your Internship DNA with Paperino. Analyze your skills, resume, projects, GitHub profile and internship readiness to discover strengths, gaps and personalized growth recommendations.",
                "browserRequirements": "Requires JavaScript. Requires HTML5."
              },
              {
                "@type": "BreadcrumbList",
                "@id": "https://www.paperino.site/career-dna#breadcrumb",
                "itemListElement": [
                  {
                    "@type": "ListItem",
                    "position": 1,
                    "name": "Paperino",
                    "item": "https://www.paperino.site"
                  },
                  {
                    "@type": "ListItem",
                    "position": 2,
                    "name": "Internship DNA",
                    "item": "https://www.paperino.site/career-dna"
                  }
                ]
              },
              {
                "@type": "FAQPage",
                "@id": "https://www.paperino.site/career-dna#faq",
                "mainEntity": [
                  {
                    "@type": "Question",
                    "name": "What is Internship DNA?",
                    "acceptedAnswer": {
                      "@type": "Answer",
                      "text": "Paperino Internship DNA combines information about your skills, projects, resume and developer profile to create a structured view of your readiness for verified internships and tech opportunities."
                    }
                  },
                  {
                    "@type": "Question",
                    "name": "How does Internship DNA analyze student skills?",
                    "acceptedAnswer": {
                      "@type": "Answer",
                      "text": "Internship DNA evaluates programming languages, frameworks, tools, academic CGPA, certifications, resume details, and verified technical project evidence."
                    }
                  },
                  {
                    "@type": "Question",
                    "name": "Can Internship DNA analyze GitHub projects?",
                    "acceptedAnswer": {
                      "@type": "Answer",
                      "text": "Yes! Internship DNA connects directly with Paperino GitHub Intelligence to inspect code depth, project evidence, and engineering quality from your public GitHub profile."
                    }
                  },
                  {
                    "@type": "Question",
                    "name": "Can Internship DNA help with internship preparation?",
                    "acceptedAnswer": {
                      "@type": "Answer",
                      "text": "Yes, Internship DNA identifies skill gaps, strengths, and role matches so students can improve their technical background before applying for internships and placements."
                    }
                  },
                  {
                    "@type": "Question",
                    "name": "Does Internship DNA replace professional career advice?",
                    "acceptedAnswer": {
                      "@type": "Answer",
                      "text": "No, Internship DNA provides data-driven career analysis and skill recommendations to guide your preparation, but is not a substitute for formal career counseling."
                    }
                  }
                ]
              }
            ]
          })
        }}
      />

      <title>Internship DNA – Student Internship Profile & Skill Analysis | Paperino</title>
      <meta name="description" content="Build your Internship DNA with Paperino. Analyze your skills, resume, projects, GitHub profile and internship readiness to discover strengths, gaps and personalized growth recommendations." />
      <link rel="canonical" href="https://www.paperino.site/career-dna" />
      <meta property="og:title" content="Internship DNA – Student Internship Profile & Skill Analysis | Paperino" />
      <meta property="og:description" content="Build your Internship DNA with Paperino. Analyze your skills, resume, projects, GitHub profile and internship readiness to discover strengths, gaps and personalized growth recommendations." />
      <meta property="og:url" content="https://www.paperino.site/career-dna" />
      <meta property="og:type" content="website" />
      <meta property="og:image" content="https://www.paperino.site/og-image.png" />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content="Internship DNA – Student Internship Profile & Skill Analysis | Paperino" />
      <meta name="twitter:description" content="Build your Internship DNA with Paperino. Analyze your skills, resume, projects, GitHub profile and internship readiness to discover strengths, gaps and personalized growth recommendations." />

      <AmbientOrbs />

      <header className="w-full mb-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative z-10 border-b border-white/[0.06] pb-8">
        <div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-white via-purple-100 to-purple-300 flex items-center gap-3">
            Discover Your Internship DNA <span className="text-sm font-semibold tracking-wider text-purple-400 bg-purple-500/10 border border-purple-500/30 px-3 py-1 rounded-full uppercase">AI Mentor</span>
          </h1>
          <p className="text-gray-300 text-sm mt-2 max-w-2xl leading-relaxed">
            Paperino Internship DNA combines information about your skills, projects, resume and developer profile to create a structured view of your internship readiness. It helps students understand their strengths, identify skill gaps and discover areas they can improve before applying for verified internships.
          </p>
        </div>

        {profile && (
          <div className="flex items-center gap-3">
            {!isEditing && (
              <button
                onClick={() => setShowProfileModal(true)}
                className="px-4 py-2 rounded-full border border-purple-500/30 bg-purple-500/10 text-purple-300 hover:text-white hover:bg-purple-500/20 transition text-xs font-semibold cursor-pointer flex items-center gap-2 shadow-[0_0_15px_rgba(168,85,247,0.2)]"
              >
                <User size={12} />
                View DNA Profile
              </button>
            )}
            <button
              onClick={() => {
                setIsEditing(!isEditing);
                setActiveStep(1);
              }}
              className="px-4 py-2 rounded-full border border-white/10 bg-white/5 text-gray-300 hover:text-white hover:bg-white/10 transition text-xs font-semibold cursor-pointer flex items-center gap-2"
            >
              <Edit2 size={12} />
              {isEditing ? "View Matches" : "Edit Profile"}
            </button>
          </div>
        )}
      </header>

      <div className="w-full relative z-10">
        {!isAllowed ? (
          <div className="backdrop-blur-3xl bg-white/[0.04] border border-purple-500/25 rounded-3xl p-12 text-center max-w-xl mx-auto space-y-5 shadow-[0_0_50px_rgba(168,85,247,0.15)] my-12">
            <div className="w-16 h-16 rounded-2xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center mx-auto text-purple-400">
              <Lock size={32} />
            </div>
            <h3 className="text-2xl font-bold text-white">Internship DNA is Locked</h3>
            <p className="text-sm text-gray-400 max-w-md mx-auto leading-relaxed">
              Paperino Internship DNA is available on Paperino Pro and Premium plans. Upgrade to build your verified tech profile, match with live internship opportunities, and analyze engineering readiness.
            </p>
            <div className="pt-2">
              <Link
                href="/pricing"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-bold text-xs shadow-lg transition-all"
              >
                Unlock with Pro (₹59/mo)
              </Link>
            </div>
          </div>
        ) : (!profile || isEditing) ? (
          // ONBOARDING & EDIT PROFILE FORM SCREEN
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 pb-20">
            
            {/* Form Editor column */}
            <div className="lg:col-span-2 bg-[#0c0916]/80 border border-white/10 rounded-[2.5rem] p-4 sm:p-10 shadow-2xl relative overflow-hidden">
              <div className="flex justify-between items-start gap-3 sm:items-center mb-8 border-b border-white/[0.05] pb-6">
                <div>
                  <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
                    <GraduationCap className="text-purple-400 shrink-0" />
                    <span>{profile ? "Edit Internship DNA Profile" : "Onboard Internship DNA"}</span>
                  </h2>
                  <p className="text-xs text-gray-500 mt-0.5">Fill out your profile details below.</p>
                </div>
                <div className="text-xs sm:text-sm font-medium text-purple-400 bg-purple-500/10 px-2.5 sm:px-3 py-1 rounded-full border border-purple-500/20 whitespace-nowrap shrink-0">
                  Step {formatSerial(activeStep)} of {formatSerial(4)}
                </div>
              </div>

              <div className="space-y-6">
                {activeStep === 1 && (
                  <div className="space-y-4 animate-in fade-in duration-200">
                    <h3 className="text-sm font-bold text-purple-300 uppercase tracking-wider mb-2">Personal & Basic Details</h3>
                    <div>
                      <label className="block text-xs text-gray-400 mb-1.5 font-medium">Full Name</label>
                      <input
                        type="text"
                        required
                        id="fullName"
                        value={formData.fullName}
                        onChange={e => setFormData({ ...formData, fullName: e.target.value })}
                        onBlur={e => setFormData({ ...formData, fullName: toProperCase(e.target.value) })}
                        placeholder="e.g. Sajid Mohamed"
                        className="w-full px-4 py-3 rounded-2xl bg-white/5 border border-white/10 focus:border-purple-500 focus:outline-none text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-400 mb-1.5 font-medium">College Name</label>
                      <input
                        type="text"
                        required
                        id="college"
                        value={formData.college}
                        onChange={e => setFormData({ ...formData, college: e.target.value })}
                        placeholder="e.g. SRM University"
                        className="w-full px-4 py-3 rounded-2xl bg-white/5 border border-white/10 focus:border-purple-500 focus:outline-none text-sm text-white"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="sm:col-span-1">
                        <label className="block text-xs text-gray-400 mb-1.5 font-medium">Department</label>
                        <input
                          type="text"
                          required
                          id="department"
                          value={formData.department}
                          onChange={e => setFormData({ ...formData, department: e.target.value })}
                          placeholder="e.g. CSE, ECE"
                          className="w-full px-4 py-3 rounded-2xl bg-white/5 border border-white/10 focus:border-purple-500 focus:outline-none text-sm text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-gray-400 mb-1.5 font-medium">Current Year</label>
                        <select
                          value={formData.currentYear}
                          onChange={e => setFormData({ ...formData, currentYear: Number(e.target.value) })}
                          className="w-full px-4 py-3 rounded-2xl bg-white/5 border border-white/10 focus:border-purple-500 focus:outline-none text-sm text-white"
                        >
                          {[1, 2, 3, 4].map(y => (
                            <option key={y} value={y} className="bg-[#0c0916]">Year {y}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs text-gray-400 mb-1.5 font-medium">Graduation Year</label>
                        <input
                          type="number"
                          required
                          value={formData.graduationYear}
                          onChange={e => {
                            const clean = e.target.value.replace(/^0+(?=\d)/, '');
                            e.target.value = clean;
                            setFormData({ ...formData, graduationYear: Number(clean) || 0 });
                          }}
                          className="w-full px-4 py-3 rounded-2xl bg-white/5 border border-white/10 focus:border-purple-500 focus:outline-none text-sm text-white"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {activeStep === 2 && (
                  <div className="space-y-4 animate-in fade-in duration-200">
                    <h3 className="text-sm font-bold text-purple-300 uppercase tracking-wider mb-2">Career Goals</h3>
                    <div>
                      <label className="block text-xs text-gray-400 mb-1.5 font-medium">Dream Role</label>
                      <input
                        type="text"
                        required
                        id="dreamRole"
                        value={formData.dreamRole}
                        onChange={e => setFormData({ ...formData, dreamRole: e.target.value })}
                        placeholder="e.g. Software Engineer"
                        className="w-full px-4 py-3 rounded-2xl bg-white/5 border border-white/10 focus:border-purple-500 focus:outline-none text-sm text-white"
                      />
                    </div>
                    <div className="grid grid-cols-1 gap-4">
                      <div>
                        <label className="block text-xs text-gray-400 mb-1.5 font-medium">Core Goal</label>
                        <select
                          id="careerGoal"
                          value={formData.goal}
                          onChange={e => setFormData({ ...formData, goal: e.target.value as any })}
                          className="w-full px-4 py-3 rounded-2xl bg-white/5 border border-white/10 focus:border-purple-500 focus:outline-none text-sm text-white"
                        >
                          <option value="internship" className="bg-[#0c0916]">Internship Opportunities</option>
                          <option value="placement" className="bg-[#0c0916]">Full-time Placement</option>
                          <option value="higher_studies" className="bg-[#0c0916]">Higher Studies / Research</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                {activeStep === 3 && (
                  <div className="space-y-4 animate-in fade-in duration-200">
                    <h3 className="text-sm font-bold text-purple-300 uppercase tracking-wider mb-2">Academic Profile</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <div className="flex justify-between items-center mb-1.5">
                          <label className="block text-xs text-gray-400 font-medium">Current CGPA</label>
                          <Link href="/gpa" target="_blank" className="text-[10px] text-purple-400 hover:underline">Open GPA Calculator</Link>
                        </div>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          max="10"
                          required
                          id="cgpa"
                          value={formData.cgpa}
                          onChange={e => {
                            const clean = e.target.value.replace(/^0+(?=\d)/, '');
                            e.target.value = clean;
                            setFormData({ ...formData, cgpa: Number(clean) || 0 });
                          }}
                          placeholder="e.g. 8.5"
                          className="w-full px-4 py-3 rounded-2xl bg-white/5 border border-white/10 focus:border-purple-500 focus:outline-none text-sm text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-gray-400 mb-1.5 font-medium">Active Backlogs</label>
                        <input
                          type="number"
                          required
                          value={formData.activeBacklogs}
                          onChange={e => {
                            const clean = e.target.value.replace(/^0+(?=\d)/, '');
                            e.target.value = clean;
                            setFormData({ ...formData, activeBacklogs: Number(clean) || 0 });
                          }}
                          className="w-full px-4 py-3 rounded-2xl bg-white/5 border border-white/10 focus:border-purple-500 focus:outline-none text-sm text-white"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs text-gray-400 mb-1.5 font-medium">10th Class Percentage / Grade</label>
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          max="100"
                          required
                          value={formData.tenthPercentage}
                          onChange={e => {
                            const clean = e.target.value.replace(/^0+(?=\d)/, '');
                            e.target.value = clean;
                            setFormData({ ...formData, tenthPercentage: Number(clean) || 0 });
                          }}
                          className="w-full px-4 py-3 rounded-2xl bg-white/5 border border-white/10 focus:border-purple-500 focus:outline-none text-sm text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-gray-400 mb-1.5 font-medium">12th Class Percentage / Grade</label>
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          max="100"
                          required
                          value={formData.twelfthPercentage}
                          onChange={e => {
                            const clean = e.target.value.replace(/^0+(?=\d)/, '');
                            e.target.value = clean;
                            setFormData({ ...formData, twelfthPercentage: Number(clean) || 0 });
                          }}
                          className="w-full px-4 py-3 rounded-2xl bg-white/5 border border-white/10 focus:border-purple-500 focus:outline-none text-sm text-white"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {activeStep === 4 && (
                  <div id="skillsSection" className="space-y-4 animate-in fade-in duration-200">
                    <h3 className="text-sm font-bold text-purple-300 uppercase tracking-wider mb-2">Technical Profile & Links</h3>
                    
                    {/* Resume Upload parsing section */}
                    <div className="p-4 rounded-2xl border border-dashed border-white/10 bg-white/[0.02]">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-xs font-semibold text-white">Upload Resume (Optional)</span>
                        {uploadingResume && <span className="text-[10px] text-purple-400 animate-pulse">ATS Parsing...</span>}
                      </div>
                      <label className="flex flex-col items-center justify-center h-20 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition cursor-pointer">
                        <Upload size={18} className="text-gray-400 mb-1" />
                        <span className="text-xs text-gray-300">Click to upload PDF or DOCX</span>
                        <input type="file" onChange={handleResumeUpload} className="hidden" accept=".pdf,.docx" disabled={uploadingResume} />
                      </label>
                      {formData.resumeText && (
                        <div className="flex items-center gap-1.5 text-[10px] text-emerald-400 mt-2 font-medium">
                          <CheckCircle size={10} /> Resume details successfully integrated!
                        </div>
                      )}
                    </div>

                    {/* GitHub Intelligence (Optional Component) */}
                    <GitHubIntelligence
                      initialUsername={formData.github.replace(/https?:\/\/github\.com\//, "").replace(/\/$/, "")}
                      onAnalysisComplete={(analysisData) => {
                        setFormData(prev => {
                          const updatedGithub = `https://github.com/${analysisData.username}`;
                          const mergedLanguages = Array.from(new Set([...prev.languages, ...analysisData.mostUsedLanguages.map(l => l.language)]));
                          const mergedFrameworks = Array.from(new Set([...prev.frameworks, ...analysisData.detectedSkills]));
                          return {
                            ...prev,
                            github: updatedGithub,
                            languages: mergedLanguages,
                            frameworks: mergedFrameworks,
                          };
                        });
                        showToast(`GitHub Intelligence synced ${analysisData.detectedSkills.length} skills from @${analysisData.username}!`, "success");
                      }}
                    />

                    {/* GitHub, LinkedIn & Portfolio Profile Links - Displayed upfront */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-2xl bg-white/[0.02] border border-white/5">
                      <div>
                        <label className="block text-xs text-gray-300 mb-1.5 font-semibold">GitHub Profile URL</label>
                        <input
                          type="url"
                          value={formData.github}
                          onChange={e => setFormData({ ...formData, github: e.target.value })}
                          placeholder="e.g. https://github.com/username"
                          className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 focus:border-purple-500 focus:outline-none text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-gray-300 mb-1.5 font-semibold">LinkedIn Profile URL</label>
                        <input
                          type="url"
                          value={formData.linkedin}
                          onChange={e => setFormData({ ...formData, linkedin: e.target.value })}
                          placeholder="e.g. https://linkedin.com/in/username"
                          className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 focus:border-purple-500 focus:outline-none text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-gray-300 mb-1.5 font-semibold">Portfolio URL</label>
                        <input
                          type="url"
                          value={formData.portfolio}
                          onChange={e => setFormData({ ...formData, portfolio: e.target.value })}
                          placeholder="e.g. https://myportfolio.com"
                          className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 focus:border-purple-500 focus:outline-none text-xs text-white"
                        />
                      </div>
                    </div>

                    {/* Languages Input */}
                    {/* Programming Languages Input */}
                    <div>
                      <label className="block text-xs text-gray-400 mb-1 font-medium">Programming Languages</label>
                      <div className="flex gap-1.5 sm:gap-2 mb-2">
                        <input
                          type="text"
                          value={langInput}
                          onChange={e => setLangInput(e.target.value)}
                          placeholder="Or type custom language..."
                          className="flex-1 min-w-0 px-3 sm:px-4 py-2 rounded-xl bg-white/5 border border-white/10 focus:outline-none text-xs text-white placeholder:text-[11px] sm:placeholder:text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setActiveDropdown(activeDropdown === "languages" ? null : "languages");
                          }}
                          className="px-2.5 sm:px-3 py-2 shrink-0 rounded-xl bg-white/5 border border-white/10 text-gray-300 text-xs font-medium hover:bg-white/10 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                        >
                          Choose ▼
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (langInput.trim()) {
                              setFormData(prev => ({ ...prev, languages: Array.from(new Set([...prev.languages, langInput.trim()])) }));
                              setLangInput("");
                            }
                          }}
                          className="px-3 py-2 shrink-0 rounded-xl bg-purple-600 text-white text-xs font-bold hover:bg-purple-700 transition cursor-pointer whitespace-nowrap"
                        >
                          Add
                        </button>
                      </div>

                      {/* Dropdown Panel */}
                      {activeDropdown === "languages" && (
                        <div className="p-3 bg-[#0a0712] border border-white/10 rounded-xl mb-3 space-y-2 max-h-48 overflow-y-auto animate-in slide-in-from-top-2 duration-150">
                          <input
                            type="text"
                            value={langSearch}
                            onChange={e => setLangSearch(e.target.value)}
                            placeholder="Search programming languages..."
                            className="w-full px-3 py-1.5 rounded-lg bg-white/5 border border-white/5 focus:outline-none text-xs text-white mb-2"
                          />
                          <div className="flex flex-wrap gap-1.5">
                            {PREDEFINED_LANGUAGES.filter(item => item.toLowerCase().includes(langSearch.toLowerCase())).map((item, idx) => {
                              const isSelected = formData.languages.includes(item);
                              return (
                                <button
                                  type="button"
                                  key={idx}
                                  onClick={() => {
                                    if (isSelected) {
                                      setFormData(prev => ({ ...prev, languages: prev.languages.filter(l => l !== item) }));
                                    } else {
                                      setFormData(prev => ({ ...prev, languages: [...prev.languages, item] }));
                                    }
                                  }}
                                  className={`text-[10px] px-2.5 py-1 rounded-lg border transition ${
                                    isSelected
                                      ? "bg-purple-600/30 border-purple-500 text-purple-300 font-semibold"
                                      : "bg-white/5 border-white/5 text-gray-400 hover:text-white"
                                  }`}
                                >
                                  {item} {isSelected ? "✓" : "+"}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      <div className="flex flex-wrap gap-1">
                        {formData.languages.map((l, idx) => (
                          <span key={idx} className="inline-flex items-center gap-1 text-[10px] bg-purple-500/10 border border-purple-500/20 text-purple-300 px-2 py-0.5 rounded">
                            {l}
                            <button type="button" onClick={() => setFormData(prev => ({ ...prev, languages: prev.languages.filter(item => item !== l) }))} className="text-purple-400 hover:text-white font-bold ml-0.5">×</button>
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Languages Known Input (Spoken/Written Languages) */}
                    <div>
                      <label className="block text-xs text-gray-400 mb-1 font-medium">Languages Known (Spoken/Written)</label>
                      <div className="flex gap-1.5 sm:gap-2 mb-2">
                        <input
                          type="text"
                          value={spokenInput}
                          onChange={e => setSpokenInput(e.target.value)}
                          placeholder="Or type custom spoken language..."
                          className="flex-1 min-w-0 px-3 sm:px-4 py-2 rounded-xl bg-white/5 border border-white/10 focus:outline-none text-xs text-white placeholder:text-[11px] sm:placeholder:text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setActiveDropdown(activeDropdown === "languagesKnown" ? null : "languagesKnown");
                          }}
                          className="px-2.5 sm:px-3 py-2 shrink-0 rounded-xl bg-white/5 border border-white/10 text-gray-300 text-xs font-medium hover:bg-white/10 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                        >
                          Choose ▼
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (spokenInput.trim()) {
                              setFormData(prev => ({ ...prev, languagesKnown: Array.from(new Set([...prev.languagesKnown, spokenInput.trim()])) }));
                              setSpokenInput("");
                            }
                          }}
                          className="px-3 py-2 shrink-0 rounded-xl bg-purple-600 text-white text-xs font-bold hover:bg-purple-700 transition cursor-pointer whitespace-nowrap"
                        >
                          Add
                        </button>
                      </div>

                      {/* Dropdown Panel */}
                      {activeDropdown === "languagesKnown" && (
                        <div className="p-3 bg-[#0a0712] border border-white/10 rounded-xl mb-3 space-y-2 max-h-48 overflow-y-auto animate-in slide-in-from-top-2 duration-150">
                          <input
                            type="text"
                            value={spokenSearch}
                            onChange={e => setSpokenSearch(e.target.value)}
                            placeholder="Search spoken languages..."
                            className="w-full px-3 py-1.5 rounded-lg bg-white/5 border border-white/5 focus:outline-none text-xs text-white mb-2"
                          />
                          <div className="flex flex-wrap gap-1.5">
                            {PREDEFINED_SPOKEN_LANGUAGES.filter(item => item.toLowerCase().includes(spokenSearch.toLowerCase())).map((item, idx) => {
                              const isSelected = formData.languagesKnown.includes(item);
                              return (
                                <button
                                  type="button"
                                  key={idx}
                                  onClick={() => {
                                    if (isSelected) {
                                      setFormData(prev => ({ ...prev, languagesKnown: prev.languagesKnown.filter(l => l !== item) }));
                                    } else {
                                      setFormData(prev => ({ ...prev, languagesKnown: [...prev.languagesKnown, item] }));
                                    }
                                  }}
                                  className={`text-[10px] px-2.5 py-1 rounded-lg border transition ${
                                    isSelected
                                      ? "bg-purple-600/30 border-purple-500 text-purple-300 font-semibold"
                                      : "bg-white/5 border-white/5 text-gray-400 hover:text-white"
                                  }`}
                                >
                                  {item} {isSelected ? "✓" : "+"}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      <div className="flex flex-wrap gap-1">
                        {formData.languagesKnown.map((l, idx) => (
                          <span key={idx} className="inline-flex items-center gap-1 text-[10px] bg-purple-500/10 border border-purple-500/20 text-purple-300 px-2 py-0.5 rounded">
                            {l}
                            <button type="button" onClick={() => setFormData(prev => ({ ...prev, languagesKnown: prev.languagesKnown.filter(item => item !== l) }))} className="text-purple-400 hover:text-white font-bold ml-0.5">×</button>
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Frameworks Input */}
                    {/* Frameworks Input */}
                    <div>
                      <label className="block text-xs text-gray-400 mb-1 font-medium">Frameworks</label>
                      <div className="flex gap-1.5 sm:gap-2 mb-2">
                        <input
                          type="text"
                          value={frameworkInput}
                          onChange={e => setFrameworkInput(e.target.value)}
                          placeholder="Or type custom framework..."
                          className="flex-1 min-w-0 px-3 sm:px-4 py-2 rounded-xl bg-white/5 border border-white/10 focus:outline-none text-xs text-white placeholder:text-[11px] sm:placeholder:text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setActiveDropdown(activeDropdown === "frameworks" ? null : "frameworks");
                          }}
                          className="px-2.5 sm:px-3 py-2 shrink-0 rounded-xl bg-white/5 border border-white/10 text-gray-300 text-xs font-medium hover:bg-white/10 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                        >
                          Choose ▼
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (frameworkInput.trim()) {
                              setFormData(prev => ({ ...prev, frameworks: Array.from(new Set([...prev.frameworks, frameworkInput.trim()])) }));
                              setFrameworkInput("");
                            }
                          }}
                          className="px-3 py-2 shrink-0 rounded-xl bg-purple-600 text-white text-xs font-bold hover:bg-purple-700 transition cursor-pointer whitespace-nowrap"
                        >
                          Add
                        </button>
                      </div>

                      {/* Dropdown Panel */}
                      {activeDropdown === "frameworks" && (
                        <div className="p-3 bg-[#0a0712] border border-white/10 rounded-xl mb-3 space-y-2 max-h-48 overflow-y-auto animate-in slide-in-from-top-2 duration-150">
                          <input
                            type="text"
                            value={frameworkSearch}
                            onChange={e => setFrameworkSearch(e.target.value)}
                            placeholder="Search frameworks..."
                            className="w-full px-3 py-1.5 rounded-lg bg-white/5 border border-white/5 focus:outline-none text-xs text-white mb-2"
                          />
                          <div className="flex flex-wrap gap-1.5">
                            {PREDEFINED_FRAMEWORKS.filter(item => item.toLowerCase().includes(frameworkSearch.toLowerCase())).map((item, idx) => {
                              const isSelected = formData.frameworks.includes(item);
                              return (
                                <button
                                  type="button"
                                  key={idx}
                                  onClick={() => {
                                    if (isSelected) {
                                      setFormData(prev => ({ ...prev, frameworks: prev.frameworks.filter(f => f !== item) }));
                                    } else {
                                      setFormData(prev => ({ ...prev, frameworks: [...prev.frameworks, item] }));
                                    }
                                  }}
                                  className={`text-[10px] px-2.5 py-1 rounded-lg border transition ${
                                    isSelected
                                      ? "bg-purple-600/30 border-purple-500 text-purple-300 font-semibold"
                                      : "bg-white/5 border-white/5 text-gray-400 hover:text-white"
                                  }`}
                                >
                                  {item} {isSelected ? "✓" : "+"}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      <div className="flex flex-wrap gap-1">
                        {formData.frameworks.map((f, idx) => (
                          <span key={idx} className="inline-flex items-center gap-1 text-[10px] bg-purple-500/10 border border-purple-500/20 text-purple-300 px-2 py-0.5 rounded">
                            {f}
                            <button type="button" onClick={() => setFormData(prev => ({ ...prev, frameworks: prev.frameworks.filter(item => item !== f) }))} className="text-purple-400 hover:text-white font-bold ml-0.5">×</button>
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Tools Input */}
                    <div>
                      <label className="block text-xs text-gray-400 mb-1 font-medium">Tools</label>
                      <div className="flex gap-1.5 sm:gap-2 mb-2">
                        <input
                          type="text"
                          value={toolInput}
                          onChange={e => setToolInput(e.target.value)}
                          placeholder="Or type custom tool..."
                          className="flex-1 min-w-0 px-3 sm:px-4 py-2 rounded-xl bg-white/5 border border-white/10 focus:outline-none text-xs text-white placeholder:text-[11px] sm:placeholder:text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setActiveDropdown(activeDropdown === "tools" ? null : "tools");
                          }}
                          className="px-2.5 sm:px-3 py-2 shrink-0 rounded-xl bg-white/5 border border-white/10 text-gray-300 text-xs font-medium hover:bg-white/10 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                        >
                          Choose ▼
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (toolInput.trim()) {
                              setFormData(prev => ({ ...prev, tools: Array.from(new Set([...prev.tools, toolInput.trim()])) }));
                              setToolInput("");
                            }
                          }}
                          className="px-3 py-2 shrink-0 rounded-xl bg-purple-600 text-white text-xs font-bold hover:bg-purple-700 transition cursor-pointer whitespace-nowrap"
                        >
                          Add
                        </button>
                      </div>

                      {/* Dropdown Panel */}
                      {activeDropdown === "tools" && (
                        <div className="p-3 bg-[#0a0712] border border-white/10 rounded-xl mb-3 space-y-2 max-h-48 overflow-y-auto animate-in slide-in-from-top-2 duration-150">
                          <input
                            type="text"
                            value={toolSearch}
                            onChange={e => setToolSearch(e.target.value)}
                            placeholder="Search tools..."
                            className="w-full px-3 py-1.5 rounded-lg bg-white/5 border border-white/5 focus:outline-none text-xs text-white mb-2"
                          />
                          <div className="flex flex-wrap gap-1.5">
                            {PREDEFINED_TOOLS.filter(item => item.toLowerCase().includes(toolSearch.toLowerCase())).map((item, idx) => {
                              const isSelected = formData.tools.includes(item);
                              return (
                                <button
                                  type="button"
                                  key={idx}
                                  onClick={() => {
                                    if (isSelected) {
                                      setFormData(prev => ({ ...prev, tools: prev.tools.filter(t => t !== item) }));
                                    } else {
                                      setFormData(prev => ({ ...prev, tools: [...prev.tools, item] }));
                                    }
                                  }}
                                  className={`text-[10px] px-2.5 py-1 rounded-lg border transition ${
                                    isSelected
                                      ? "bg-purple-600/30 border-purple-500 text-purple-300 font-semibold"
                                      : "bg-white/5 border-white/5 text-gray-400 hover:text-white"
                                  }`}
                                >
                                  {item} {isSelected ? "✓" : "+"}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      <div className="flex flex-wrap gap-1">
                        {formData.tools.map((t, idx) => (
                          <span key={idx} className="inline-flex items-center gap-1 text-[10px] bg-purple-500/10 border border-purple-500/20 text-purple-300 px-2 py-0.5 rounded">
                            {t}
                            <button type="button" onClick={() => setFormData(prev => ({ ...prev, tools: prev.tools.filter(item => item !== t) }))} className="text-purple-400 hover:text-white font-bold ml-0.5">×</button>
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Certifications Input */}
                    <div>
                      <label className="block text-xs text-gray-400 mb-1 font-medium">Certifications</label>
                      <div className="flex gap-1.5 sm:gap-2 mb-2">
                        <input
                          type="text"
                          value={certInput}
                          onChange={e => setCertInput(e.target.value)}
                          placeholder="Or type custom certification..."
                          className="flex-1 min-w-0 px-3 sm:px-4 py-2 rounded-xl bg-white/5 border border-white/10 focus:outline-none text-xs text-white placeholder:text-[11px] sm:placeholder:text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setActiveDropdown(activeDropdown === "certifications" ? null : "certifications");
                          }}
                          className="px-2.5 sm:px-3 py-2 shrink-0 rounded-xl bg-white/5 border border-white/10 text-gray-300 text-xs font-medium hover:bg-white/10 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                        >
                          Choose ▼
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (certInput.trim()) {
                              setFormData(prev => ({ ...prev, certifications: Array.from(new Set([...prev.certifications, certInput.trim()])) }));
                              setCertInput("");
                            }
                          }}
                          className="px-3 py-2 shrink-0 rounded-xl bg-purple-600 text-white text-xs font-bold hover:bg-purple-700 transition cursor-pointer whitespace-nowrap"
                        >
                          Add
                        </button>
                      </div>

                      {/* Dropdown Panel */}
                      {activeDropdown === "certifications" && (
                        <div className="p-3 bg-[#0a0712] border border-white/10 rounded-xl mb-3 space-y-2 max-h-48 overflow-y-auto animate-in slide-in-from-top-2 duration-150">
                          <input
                            type="text"
                            value={certSearch}
                            onChange={e => setCertSearch(e.target.value)}
                            placeholder="Search certifications..."
                            className="w-full px-3 py-1.5 rounded-lg bg-white/5 border border-white/5 focus:outline-none text-xs text-white mb-2"
                          />
                          <div className="flex flex-wrap gap-1.5">
                            {PREDEFINED_CERTS.filter(item => item.toLowerCase().includes(certSearch.toLowerCase())).map((item, idx) => {
                              const isSelected = formData.certifications.includes(item);
                              return (
                                <button
                                  type="button"
                                  key={idx}
                                  onClick={() => {
                                    if (isSelected) {
                                      setFormData(prev => ({ ...prev, certifications: prev.certifications.filter(c => c !== item) }));
                                    } else {
                                      setFormData(prev => ({ ...prev, certifications: [...prev.certifications, item] }));
                                    }
                                  }}
                                  className={`text-[10px] px-2.5 py-1 rounded-lg border transition ${
                                    isSelected
                                      ? "bg-purple-600/30 border-purple-500 text-purple-300 font-semibold"
                                      : "bg-white/5 border-white/5 text-gray-400 hover:text-white"
                                  }`}
                                >
                                  {item} {isSelected ? "✓" : "+"}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      <div className="flex flex-wrap gap-1">
                        {formData.certifications.map((c, idx) => (
                          <span key={idx} className="inline-flex items-center gap-1 text-[10px] bg-purple-500/10 border border-purple-500/20 text-purple-300 px-2 py-0.5 rounded">
                            {c}
                            <button type="button" onClick={() => setFormData(prev => ({ ...prev, certifications: prev.certifications.filter(item => item !== c) }))} className="text-purple-400 hover:text-white font-bold ml-0.5">×</button>
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Projects Input */}
                    <div>
                      <label className="block text-xs text-gray-400 mb-1.5 font-medium">Key Projects</label>
                      <div className="flex gap-1.5 sm:gap-2 mb-2">
                        <input
                          type="text"
                          value={projectInput}
                          onChange={e => setProjectInput(e.target.value)}
                          placeholder="e.g. Ecommerce Platform using MERN Stack"
                          className="flex-1 min-w-0 px-3 sm:px-4 py-2 rounded-xl bg-white/5 border border-white/10 focus:outline-none text-xs text-white placeholder:text-[11px] sm:placeholder:text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (projectInput.trim()) {
                              setFormData(prev => ({ ...prev, projects: Array.from(new Set([...prev.projects, projectInput.trim()])) }));
                              setProjectInput("");
                            }
                          }}
                          className="px-3 py-2 shrink-0 rounded-xl bg-purple-600 text-white text-xs font-bold hover:bg-purple-700 transition cursor-pointer whitespace-nowrap"
                        >
                          Add
                        </button>
                      </div>
                      <div className="space-y-1">
                        {formData.projects.map((p, idx) => (
                          <div key={idx} className="flex justify-between items-center text-[10px] bg-white/5 border border-white/10 text-gray-300 px-2 py-1.5 rounded">
                            <span>{p}</span>
                            <button type="button" onClick={() => setFormData(prev => ({ ...prev, projects: prev.projects.filter(item => item !== p) }))} className="text-rose-400 hover:text-rose-300 font-bold ml-2">×</button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Onboarding Navigation buttons */}
                <div className="flex justify-between border-t border-white/[0.05] pt-6 mt-8">
                  {activeStep > 1 ? (
                    <button
                      type="button"
                      onClick={() => setActiveStep(prev => prev - 1)}
                      className="px-6 py-2.5 rounded-full border border-white/10 bg-white/5 text-gray-300 hover:text-white transition text-xs font-semibold cursor-pointer"
                    >
                      Back
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => { if (profile) setIsEditing(false); }}
                      className="px-6 py-2.5 rounded-full border border-white/10 bg-white/5 text-gray-300 hover:text-white transition text-xs font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}

                  {activeStep < 4 ? (
                    <button
                      type="button"
                      onClick={handleContinue}
                      className="px-6 py-2.5 rounded-full bg-purple-600 hover:bg-purple-500 text-white transition text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      Continue <ArrowRight size={14} />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleSubmit}
                      disabled={analysing}
                      className="px-6 py-2.5 rounded-full bg-gradient-to-r from-purple-500 to-fuchsia-500 text-white font-semibold hover:shadow-[0_0_20px_rgba(139,92,246,0.5)] transition-all text-xs flex items-center gap-2 cursor-pointer"
                    >
                      {analysing && <RefreshCw size={12} className="animate-spin" />}
                      {analysing ? "Analyzing Internship DNA..." : "Generate Internship DNA Analysis"}
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Live Progress Preview (Right panel inside onboarding / edit mode) */}
            <div className="space-y-6">
              <div className="rounded-[2.5rem] border border-white/5 bg-[#0f0a1a]/40 backdrop-blur-xl p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <TrendingUp className="text-purple-400" />
                  <h3 className="text-md font-bold text-white">Live Progress Preview</h3>
                </div>
                
                {/* Progress bar */}
                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-gray-300">
                    <span className="font-semibold">Completeness</span>
                    <span className="font-bold text-purple-400">{progressMetrics.percentage}%</span>
                  </div>
                  <div className="w-full h-3 rounded-full bg-white/5 overflow-hidden border border-white/10">
                    <div
                      className="h-full bg-gradient-to-r from-purple-500 to-fuchsia-500 transition-all duration-300 ease-out"
                      style={{ width: `${progressMetrics.percentage}%` }}
                    />
                  </div>
                </div>

                {/* Estimate */}
                <div className="p-3 bg-purple-500/10 border border-purple-500/20 rounded-xl">
                  <span className="block text-[9px] text-purple-300 font-bold uppercase tracking-wider mb-0.5">Estimated Improvement:</span>
                  <span className="text-sm font-extrabold text-white">
                    +{progressMetrics.estimatedImprovement}% after completing missing items
                  </span>
                </div>

                {/* Live Checklist */}
                <div className="space-y-1.5 pt-2 border-t border-white/[0.05]">
                  <span className="block text-[10px] text-gray-500 uppercase tracking-widest font-bold">Profile Checklist:</span>
                  {progressMetrics.checklist.map((item, idx) => (
                    <div key={idx} className="flex gap-2 text-xs items-center text-gray-300">
                      {item.checked ? (
                        <CheckSquare size={13} className="text-purple-400 shrink-0" />
                      ) : (
                        <Square size={13} className="text-gray-600 shrink-0" />
                      )}
                      <span className={item.checked ? "text-gray-300 font-medium" : "text-gray-500"}>{item.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

          </div>
        ) : (
          // MAIN PREMIUM MENTOR DASHBOARD SCREEN
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 pb-20">
            {/* LEFT 2 COLUMNS: Progress Card and opportunities list (No sections here!) */}
            <div className="lg:col-span-2 space-y-6">
              
              {/* GitHub Intelligence Dashboard Widget */}
              {profile?.github && (
                <GitHubIntelligence
                  initialUsername={profile.github.replace(/https?:\/\/github\.com\//, "").replace(/\/$/, "")}
                />
              )}

              {/* CAREER PROGRESS SECTION (Placed right at the top of the feed) */}
              <div className="rounded-[2.5rem] border border-white/5 bg-[#0f0a1a]/40 backdrop-blur-xl p-8 space-y-6 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/10 rounded-full blur-[40px] pointer-events-none"></div>
                <div className="flex justify-between items-center">
                  <h3 className="text-xl font-bold text-white flex items-center gap-2">
                    <TrendingUp className="text-purple-400" />
                    Career Progress
                  </h3>
                  {analysis?.readinessLevel && (
                    <span className={`inline-flex items-center gap-1.5 text-xs px-3 py-1 rounded-full font-bold border ${
                      analysis.readinessLevel === "High Ready" ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" :
                      analysis.readinessLevel === "Medium Ready" ? "bg-yellow-500/10 text-yellow-400 border-yellow-500/20" :
                      "bg-rose-500/10 text-rose-400 border-rose-500/20"
                    }`}>
                      {analysis.readinessLevel === "High Ready" ? (
                        <><Icon3D name="status-green" size={13} /><span>High Ready</span></>
                      ) : analysis.readinessLevel === "Medium Ready" ? (
                        <><Icon3D name="status-yellow" size={13} /><span>Medium Ready</span></>
                      ) : (
                        <><Icon3D name="status-red" size={13} /><span>Beginner</span></>
                      )}
                    </span>
                  )}
                </div>

                <div className="space-y-4">
                  {/* Progress bar */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs text-gray-300">
                      <span className="font-semibold">Profile Completeness</span>
                      <span className="font-bold text-purple-400 text-sm">{progressMetrics.percentage}%</span>
                    </div>
                    <div className="w-full h-3 rounded-full bg-white/5 overflow-hidden border border-white/10">
                      <div
                        className="h-full bg-gradient-to-r from-purple-500 to-fuchsia-500 transition-all duration-300"
                        style={{ width: `${progressMetrics.percentage}%` }}
                      />
                    </div>
                  </div>

                  {/* Estimated profile improvement */}
                  <div className="p-4 bg-purple-500/10 border border-purple-500/20 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <span className="block text-[10px] text-purple-400 font-bold uppercase tracking-wider mb-0.5">Estimated Improvement:</span>
                      <p className="text-sm font-extrabold text-white">
                        +{progressMetrics.estimatedImprovement}% after completing missing items
                      </p>
                    </div>
                    <span className="text-[10px] text-gray-500 italic">Estimated from profile items</span>
                  </div>

                  {/* Checklist and missing suggestions grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-white/[0.05]">
                    {/* Checklist */}
                    <div className="space-y-2">
                      <span className="block text-[10px] text-gray-500 uppercase tracking-widest font-bold">Profile Checklist:</span>
                      <div className="space-y-1.5">
                        {progressMetrics.checklist.map((item, idx) => (
                          <div key={idx} className="flex gap-2 text-xs items-center text-gray-300">
                            {item.checked ? (
                              <CheckSquare size={14} className="text-purple-400 shrink-0" />
                            ) : (
                              <Square size={14} className="text-gray-600 shrink-0" />
                            )}
                            <span className={item.checked ? "text-gray-300 font-semibold" : "text-gray-500"}>
                              {item.label}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Suggestions recommendations */}
                    <div className="space-y-2">
                      <span className="block text-[10px] text-gray-500 uppercase tracking-widest font-bold">Suggested Actions:</span>
                      <div className="space-y-1.5">
                        {progressMetrics.suggestions.map((s, idx) => (
                          <div key={idx} className="flex gap-2 text-xs items-start text-purple-300">
                            <span className="text-purple-400">•</span>
                            <span>{s}</span>
                          </div>
                        ))}
                        {progressMetrics.suggestions.length === 0 && (
                          <div className="text-xs text-emerald-400 flex items-center gap-1 font-semibold">
                            <CheckCircle size={14} /> Congratulations! Your profile is 100% complete!
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                </div>
              </div>

              {/* Opportunities Feed */}
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-2">
                  <div className="flex items-center gap-3">
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                      <Briefcase className="text-purple-400" />
                      Recommended Internships
                    </h3>
                    <button
                      onClick={() => triggerAnalysis(formData, true)}
                      disabled={analysing}
                      className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-purple-600/80 hover:bg-purple-600 border border-purple-500/30 text-white transition text-xs font-bold cursor-pointer shadow-[0_0_15px_rgba(168,85,247,0.25)] hover:shadow-[0_0_20px_rgba(168,85,247,0.4)]"
                    >
                      <RefreshCw size={12} className={analysing ? "animate-spin" : ""} />
                      {analysing ? "Syncing..." : "Sync AI"}
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {["All", "High Match", "Medium Match", "Stretch Opportunity"].map((f) => (
                      <button
                        key={f}
                        onClick={() => setActiveFilter(f as any)}
                        className={`px-3 py-1.5 rounded-full border text-[10px] font-bold transition cursor-pointer ${
                          activeFilter === f
                            ? "bg-purple-600 border-purple-500 text-white shadow-md shadow-purple-500/10"
                            : "bg-white/5 border-white/5 text-gray-400 hover:text-white"
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4">
                  {filteredOpportunities.length === 0 ? (
                    <div className="text-center py-12 bg-white/[0.01] border border-white/5 rounded-2xl text-gray-500 text-sm">
                      {(!analysis?.opportunities || analysis.opportunities.length === 0)
                        ? "No active internships matching your profile are currently available."
                        : activeFilter === "High Match"
                        ? "No high match internships are available at the moment. Try expanding your skills or check back later."
                        : activeFilter === "Medium Match"
                        ? "No medium match internships are available at the moment. Try expanding your skills or check back later."
                        : activeFilter === "Stretch Opportunity"
                        ? "No stretch opportunities are available at the moment. Try expanding your skills or check back later."
                        : "No matching opportunities found for the selected filter."}
                    </div>
                  ) : (
                    <>
                      {filteredOpportunities.slice(0, visibleCount).map((opp: CareerOpportunity) => (
                        <div
                          key={opp.id}
                          className="p-6 rounded-[2rem] border border-white/5 bg-[#0f0a1a]/30 hover:bg-[#0f0a1a]/50 transition-all flex flex-col justify-between gap-4 relative overflow-hidden"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                            <div className="space-y-1.5">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="px-2.5 py-1 rounded-full bg-purple-500/10 border border-purple-500/30 text-xs text-purple-300 font-extrabold tracking-wider">
                                  {opp.matchScore || 85}% MATCH
                                </span>
                                 {opp.stipend && !opp.stipend.toLowerCase().includes("unstop") && (
                                   <span className="px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20 text-[10px] text-emerald-300 font-bold">
                                     {opp.stipend}
                                   </span>
                                 )}
                                {opp.duration && (
                                  <span className="px-2 py-0.5 rounded bg-purple-500/10 border border-purple-500/20 text-[10px] text-purple-300 font-bold">
                                    {opp.duration}
                                  </span>
                                )}
                                {opp.workType && (
                                  <span className="px-2 py-0.5 rounded bg-fuchsia-500/10 border border-fuchsia-500/20 text-[10px] text-fuchsia-300 font-bold">
                                    {opp.workType}
                                  </span>
                                )}
                              </div>

                              <h4 className="text-lg font-bold text-white flex items-center gap-2 pt-1">
                                {opp.role}
                                {opp.verified !== false && <span className="text-emerald-400 text-xs" title="Verified Opportunity">✓</span>}
                              </h4>
                              <p className="text-xs text-gray-400">
                                <strong className="text-gray-200 font-semibold">{opp.company}</strong> · {opp.location}
                              </p>

                              {opp.deadline && (
                                <p className="text-[11px] text-amber-300 font-semibold flex items-center gap-1">
                                  Registration Deadline: {new Date(opp.deadline).toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" })}
                                </p>
                              )}
                            </div>

                            <div className="flex gap-2 flex-wrap sm:flex-nowrap items-center shrink-0">
                              <button
                                onClick={() => setSelectedEligibleMat(opp)}
                                className="px-3.5 py-2 rounded-full border border-white/10 hover:border-white/20 text-gray-300 hover:text-white text-[10px] font-semibold cursor-pointer"
                              >
                                Match Details
                              </button>
                              {opp.applyLink && opp.applyLink.trim() ? (
                                <a
                                  href={ensureDirectApplyUrl(opp.company, opp.applyLink, opp.role)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-5 py-2 rounded-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-bold shadow-[0_0_15px_rgba(139,92,246,0.3)] transition-all cursor-pointer text-center inline-flex items-center gap-1.5"
                                >
                                  <span>Apply Now</span>
                                  <ExternalLink size={12} />
                                </a>
                              ) : (
                                <button
                                  disabled
                                  className="px-4 py-2 rounded-full bg-white/5 border border-white/5 text-gray-500 text-[10px] font-semibold cursor-not-allowed"
                                >
                                  Registration link unavailable
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Matched & Missing Skills Breakdown */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-white/[0.015] border border-white/5 rounded-2xl p-3.5">
                            {/* Matched Skills */}
                            <div className="space-y-1">
                              <span className="block text-[10px] text-emerald-400 font-bold uppercase tracking-wider">✓ Matched Skills:</span>
                              <div className="flex flex-wrap gap-1">
                                {(opp.matchedSkills || opp.matchReasons || []).length > 0 ? (
                                  (opp.matchedSkills || opp.matchReasons).map((sk: string, idx: number) => (
                                    <span key={idx} className="text-[10px] bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 px-2 py-0.5 rounded-lg font-medium">
                                      ✓ {sk}
                                    </span>
                                  ))
                                ) : (
                                  <span className="text-[10px] text-gray-500">General qualification match</span>
                                )}
                              </div>
                            </div>

                            {/* Missing Skills */}
                            <div className="space-y-1">
                              <span className="block text-[10px] text-rose-400 font-bold uppercase tracking-wider">✗ Missing Skills:</span>
                              <div className="flex flex-wrap gap-1">
                                {opp.missingSkills && opp.missingSkills.length > 0 ? (
                                  opp.missingSkills.map((s, idx) => (
                                    <span key={idx} className="text-[10px] bg-rose-500/10 text-rose-300 border border-rose-500/20 px-2 py-0.5 rounded-lg font-medium">
                                      ! {s}
                                    </span>
                                  ))
                                ) : (
                                  <span className="text-[10px] text-emerald-400 font-medium">No missing skills detected!</span>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                      {visibleCount < filteredOpportunities.length && (
                        <div className="flex flex-col items-center justify-center pt-6 pb-2">
                          <button
                            onClick={() => setVisibleCount(prev => prev + 6)}
                            className="px-6 py-3 rounded-full border border-purple-500/30 bg-purple-500/10 hover:bg-purple-500/20 text-purple-300 font-bold text-xs transition-all flex items-center gap-2 cursor-pointer shadow-[0_0_20px_rgba(168,85,247,0.15)]"
                          >
                            <Layers size={14} />
                            Load More Opportunities ({filteredOpportunities.length - visibleCount} remaining)
                          </button>
                          <p className="text-[11px] text-gray-500 mt-2 font-medium">
                            Showing {Math.min(visibleCount, filteredOpportunities.length)} of {filteredOpportunities.length} matched opportunities
                          </p>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: AI Improvement Advisor & Hub integrations */}
            <div className="space-y-6">
              
              {/* AI Improvement Advisor */}
              <div className="rounded-[2.5rem] border border-white/5 bg-[#0f0a1a]/40 backdrop-blur-xl p-6 space-y-4">
                <h3 className="text-md font-bold text-white flex items-center gap-2">
                  AI Improvement Advisor
                </h3>
                <div className="space-y-2.5">
                  {analysis?.suggestions?.map((s: string, idx: number) => (
                    <div key={idx} className="flex gap-2.5 text-xs items-start text-gray-300 bg-white/[0.01] border border-white/5 rounded-xl p-3">
                      <TrendingUp size={14} className="text-purple-400 flex-shrink-0 mt-0.5" />
                      <span>{s}</span>
                    </div>
                  ))}
                  {(!analysis?.suggestions || analysis.suggestions.length === 0) && (
                    <p className="text-xs text-gray-500">No suggestions available.</p>
                  )}
                </div>
              </div>

              {/* AI Career Roadmap */}
              {analysis?.roadmap && analysis.roadmap.length > 0 && (
                <div className="rounded-[2.5rem] border border-white/5 bg-[#0f0a1a]/40 backdrop-blur-xl p-6 space-y-4">
                  <h3 className="text-md font-bold text-white flex items-center gap-2">
                    <TrendingUp className="text-purple-400" />
                    AI Career Roadmap
                  </h3>
                  <div className="relative pl-4 border-l border-purple-500/30 space-y-4 py-1">
                    {analysis.roadmap.map((step: string, idx: number) => (
                      <div key={idx} className="relative text-xs text-gray-300">
                        <div className="absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full bg-purple-500 border border-[#05030a] shadow-[0_0_8px_rgba(168,85,247,0.5)]" />
                        <span className="font-bold text-white block mb-0.5">Phase {formatSerial(idx + 1)}</span>
                        <span>{step}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Technical Skill Gaps & Course Recommendations */}
              {((analysis?.skillGap && analysis.skillGap.length > 0) || (analysis?.learningRecommendations && analysis.learningRecommendations.length > 0)) && (
                <div className="rounded-[2.5rem] border border-white/5 bg-[#0f0a1a]/40 backdrop-blur-xl p-6 space-y-4">
                  <h3 className="text-md font-bold text-white flex items-center gap-2">
                    <Code className="text-purple-400" />
                    Skill Gaps & Learning
                  </h3>
                  <div className="space-y-3">
                    {analysis?.skillGap && analysis.skillGap.length > 0 && (
                      <div className="space-y-1.5">
                        <span className="block text-[10px] text-rose-400 font-bold uppercase tracking-wider">Identified Skill Gaps:</span>
                        <div className="flex flex-wrap gap-1.5">
                          {analysis.skillGap.map((gap: string, idx: number) => (
                            <span key={idx} className="text-[10px] bg-rose-500/10 text-rose-300 border border-rose-500/20 px-2 py-0.5 rounded font-medium">
                              {gap}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    {analysis?.learningRecommendations && analysis.learningRecommendations.length > 0 && (
                      <div className="space-y-1.5 pt-2 border-t border-white/[0.05]">
                        <span className="block text-[10px] text-emerald-400 font-bold uppercase tracking-wider">Learning Suggestions:</span>
                        <ul className="list-disc pl-4 text-xs text-gray-300 space-y-1">
                          {analysis.learningRecommendations.map((rec: string, idx: number) => (
                            <li key={idx}>{rec}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Paperino Integration Hub */}
              <div className="rounded-[2.5rem] border border-white/5 bg-[#0f0a1a]/40 backdrop-blur-xl p-6 space-y-4">
                <h3 className="text-md font-bold text-white flex items-center gap-2">
                  <Layers className="text-purple-400" />
                  Paperino Integration Hub
                </h3>
                <div className="grid grid-cols-1 gap-2 text-xs">
                  <Link href="/ats" className="flex items-center justify-between p-3 rounded-xl border border-white/5 hover:border-white/10 hover:bg-white/5 text-gray-300 hover:text-white transition">
                    <span className="flex items-center gap-2">
                      <Code size={14} className="text-purple-400" /> ATS Resume Analyzer
                    </span>
                    <span className="text-[10px] text-gray-500">Scan score</span>
                  </Link>

                  <Link href="/gpa" className="flex items-center justify-between p-3 rounded-xl border border-white/5 hover:border-white/10 hover:bg-white/5 text-gray-300 hover:text-white transition">
                    <span className="flex items-center gap-2">
                      <GraduationCap size={14} className="text-purple-400" /> GPA / CGPA Calculator
                    </span>
                    <span className="text-[10px] text-gray-500">Grade target</span>
                  </Link>

                  <Link href="/attendance-mafia" className="flex items-center justify-between p-3 rounded-xl border border-white/5 hover:border-white/10 hover:bg-white/5 text-gray-300 hover:text-white transition">
                    <span className="flex items-center gap-2">
                      <Shield size={14} className="text-purple-400" /> Attendance Shield
                    </span>
                    <span className="text-[10px] text-gray-500">Alert bypass</span>
                  </Link>

                  <Link href="/pulse" className="flex items-center justify-between p-3 rounded-xl border border-white/5 hover:border-white/10 hover:bg-white/5 text-gray-300 hover:text-white transition">
                    <span className="flex items-center gap-2">
                      <Bell size={14} className="text-purple-400" /> Paperino Pulse
                    </span>
                    <span className="text-[10px] text-gray-500">Recruitment</span>
                  </Link>
                </div>
              </div>

            </div>
          </div>
        )}
      </div>

      {/* ELIGIBILITY DIALOG MODAL */}
      {selectedEligibleMat && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="absolute inset-0" onClick={() => setSelectedEligibleMat(null)}></div>
          <div className="relative w-full max-w-md bg-[#0c0916] border border-white/10 rounded-[2.5rem] p-6 shadow-2xl z-10 space-y-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <AlertTriangle className="text-yellow-400" />
              Eligibility Analysis
            </h3>
            <p className="text-xs text-gray-400">
              Breakdown of qualifications for **{selectedEligibleMat.role}** at **{selectedEligibleMat.company}**.
            </p>

            <div className="space-y-3">
              <div className="space-y-1.5">
                <span className="block text-[10px] text-gray-500 uppercase tracking-widest font-bold">Requirement checks:</span>
                {selectedEligibleMat.eligibilityBreakdown?.reasons?.map((r, idx) => (
                  <div key={idx} className="flex gap-2 text-xs text-rose-300 items-start">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0 mt-1.5"></span>
                    <span>{r}</span>
                  </div>
                ))}
                {(!selectedEligibleMat.eligibilityBreakdown?.reasons || selectedEligibleMat.eligibilityBreakdown.reasons.length === 0) && (
                  <div className="flex gap-2 text-xs text-emerald-300 items-center">
                    <span className="text-emerald-400 font-bold">✓</span> You meet all minimum criteria.
                  </div>
                )}
              </div>

              {selectedEligibleMat.eligibilityBreakdown?.suggestions && selectedEligibleMat.eligibilityBreakdown.suggestions.length > 0 && (
                <div className="pt-2 border-t border-white/[0.05] space-y-1.5">
                  <span className="block text-[10px] text-purple-400 uppercase tracking-widest font-bold">Action items to qualify:</span>
                  {selectedEligibleMat.eligibilityBreakdown.suggestions.map((s, idx) => (
                    <div key={idx} className="flex gap-2 text-xs text-gray-300 items-start">
                      <span className="text-purple-400">•</span>
                      <span>{s}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-4 flex justify-end">
              <button
                onClick={() => setSelectedEligibleMat(null)}
                className="px-5 py-2 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 text-xs font-semibold transition animate-hover"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FULL DNA PROFILE DETAILS MODAL (Pop-up popover drawer) */}
      {showProfileModal && profile && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
          <div className="absolute inset-0" onClick={() => setShowProfileModal(false)}></div>
          <div className="relative w-full max-w-3xl max-h-[85vh] bg-[#0c0916] border border-white/10 rounded-[2.5rem] p-6 sm:p-8 shadow-2xl z-10 flex flex-col justify-between">
            <div className="flex justify-between items-center mb-6 border-b border-white/[0.05] pb-4">
              <div>
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <BrainCircuit className="text-purple-400" />
                  Your Internship DNA Profile
                </h2>
                <p className="text-xs text-gray-500">Comprehensive structured summary of your professional assets.</p>
              </div>
              <button
                onClick={() => setShowProfileModal(false)}
                className="w-8 h-8 rounded-full bg-white/5 border border-white/10 text-gray-400 hover:text-white transition flex items-center justify-center"
              >
                <X size={16} />
              </button>
            </div>

            {/* Scrollable sections */}
            <div className="flex-1 overflow-y-auto space-y-6 pr-2">
              
              {/* SECTION 1: Career Profile */}
              <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/5 space-y-3">
                <h3 className="text-xs font-bold text-purple-400 uppercase tracking-widest">01. Personal Profile</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-gray-500 block mb-0.5">Full Name</span>
                    <span className="font-semibold text-white">{profile.fullName}</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block mb-0.5">College / Institute</span>
                    <span className="font-semibold text-white">{profile.college}</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block mb-0.5">Department / Major</span>
                    <span className="font-semibold text-white">{profile.department}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-gray-500 block mb-0.5">Current Year</span>
                      <span className="font-semibold text-white">Year {profile.currentYear}</span>
                    </div>
                    <div>
                      <span className="text-gray-500 block mb-0.5">Graduation Year</span>
                      <span className="font-semibold text-white">{profile.graduationYear}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* SECTION 2: Career Goals */}
              <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/5 space-y-3">
                <h3 className="text-xs font-bold text-purple-400 uppercase tracking-widest">02. Career Goals</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-gray-500 block mb-0.5">Dream Role</span>
                    <span className="font-semibold text-white">{profile.dreamRole}</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block mb-0.5">Career Goal</span>
                    <span className="font-semibold text-purple-300 uppercase tracking-wider">{profile.goal?.replace("_", " ")}</span>
                  </div>
                </div>
              </div>

              {/* SECTION 3: Academic Information */}
              <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/5 space-y-3">
                <h3 className="text-xs font-bold text-purple-400 uppercase tracking-widest">03. Academic Information</h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                  <div>
                    <span className="text-gray-500 block mb-0.5">Current CGPA</span>
                    <span className="font-semibold text-white">{profile.cgpa.toFixed(2)}</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block mb-0.5">10th Score / %</span>
                    <span className="font-semibold text-white">{profile.tenthPercentage}%</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block mb-0.5">12th Score / %</span>
                    <span className="font-semibold text-white">{profile.twelfthPercentage}%</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block mb-0.5">Active Backlogs</span>
                    <span className={`font-semibold ${profile.activeBacklogs > 0 ? "text-rose-400" : "text-emerald-400"}`}>{profile.activeBacklogs}</span>
                  </div>
                </div>
              </div>

              {/* SECTION 4: Technical Profile */}
              <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/5 space-y-3">
                <h3 className="text-xs font-bold text-purple-400 uppercase tracking-widest">04. Technical Profile</h3>
                
                <div className="space-y-3 text-xs">
                  {/* Skill Badges */}
                  {profile.languages?.length > 0 && (
                    <div className="flex gap-2 items-center flex-wrap">
                      <span className="text-[10px] text-gray-500 uppercase tracking-wider w-24 shrink-0">Programming:</span>
                      {profile.languages.map((l, idx) => (
                        <span key={idx} className="bg-white/5 border border-white/10 px-2 py-0.5 rounded text-[10px] text-gray-300 font-bold">{l}</span>
                      ))}
                    </div>
                  )}

                  {profile.languagesKnown?.length > 0 && (
                    <div className="flex gap-2 items-center flex-wrap">
                      <span className="text-[10px] text-gray-500 uppercase tracking-wider w-24 shrink-0">Languages Known:</span>
                      {profile.languagesKnown.map((lk, idx) => (
                        <span key={idx} className="bg-white/5 border border-white/10 px-2 py-0.5 rounded text-[10px] text-gray-300 font-bold">{lk}</span>
                      ))}
                    </div>
                  )}

                  {profile.frameworks?.length > 0 && (
                    <div className="flex gap-2 items-center flex-wrap">
                      <span className="text-[10px] text-gray-500 uppercase tracking-wider w-24 shrink-0">Frameworks:</span>
                      {profile.frameworks.map((f, idx) => (
                        <span key={idx} className="bg-white/5 border border-white/10 px-2 py-0.5 rounded text-[10px] text-gray-300 font-bold">{f}</span>
                      ))}
                    </div>
                  )}

                  {profile.tools?.length > 0 && (
                    <div className="flex gap-2 items-center flex-wrap">
                      <span className="text-[10px] text-gray-500 uppercase tracking-wider w-24 shrink-0">Tools & Infra:</span>
                      {profile.tools.map((t, idx) => (
                        <span key={idx} className="bg-white/5 border border-white/10 px-2 py-0.5 rounded text-[10px] text-gray-300 font-bold">{t}</span>
                      ))}
                    </div>
                  )}

                  {profile.certifications?.length > 0 && (
                    <div className="flex gap-2 items-center flex-wrap">
                      <span className="text-[10px] text-gray-500 uppercase tracking-wider w-24 shrink-0">Certificates:</span>
                      {profile.certifications.map((c, idx) => (
                        <span key={idx} className="bg-white/5 border border-white/10 px-2 py-0.5 rounded text-[10px] text-purple-300 font-bold">{c}</span>
                      ))}
                    </div>
                  )}

                  {profile.projects?.length > 0 && (
                    <div className="space-y-1 pt-1">
                      <span className="text-[10px] text-gray-500 uppercase tracking-wider block">Key Projects:</span>
                      {profile.projects.map((p, idx) => (
                        <div key={idx} className="bg-white/5 border border-white/10 p-2 rounded-xl text-xs text-white leading-normal">
                          {p}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Links */}
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-3 border-t border-white/[0.05]">
                    <div>
                      <span className="text-[10px] text-gray-500 uppercase tracking-wider block mb-0.5">GitHub</span>
                      {profile.github ? (
                        <a href={profile.github} target="_blank" rel="noopener noreferrer" className="text-purple-400 hover:underline truncate block">GitHub Profile</a>
                      ) : (
                        <span className="text-gray-600 italic block">Not provided</span>
                      )}
                    </div>
                    <div>
                      <span className="text-[10px] text-gray-500 uppercase tracking-wider block mb-0.5">LinkedIn</span>
                      {profile.linkedin ? (
                        <a href={profile.linkedin} target="_blank" rel="noopener noreferrer" className="text-purple-400 hover:underline truncate block">LinkedIn Profile</a>
                      ) : (
                        <span className="text-gray-600 italic block">Not provided</span>
                      )}
                    </div>
                    <div>
                      <span className="text-[10px] text-gray-500 uppercase tracking-wider block mb-0.5">Portfolio</span>
                      {profile.portfolio ? (
                        <a href={profile.portfolio} target="_blank" rel="noopener noreferrer" className="text-purple-400 hover:underline truncate block">Portfolio Website</a>
                      ) : (
                        <span className="text-gray-600 italic block">Not provided</span>
                      )}
                    </div>
                    <div>
                      <span className="text-[10px] text-gray-500 uppercase tracking-wider block mb-0.5">Resume</span>
                      {profile.resumeText ? (
                        <span className="text-emerald-400 font-semibold flex items-center gap-0.5">✓ Integrated</span>
                      ) : (
                        <span className="text-gray-600 italic block">Missing</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

            </div>

            <div className="pt-4 border-t border-white/[0.05] flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowProfileModal(false);
                  setIsEditing(true);
                  setActiveStep(1);
                }}
                className="px-5 py-2 rounded-full bg-purple-600 hover:bg-purple-500 text-xs font-semibold text-white transition cursor-pointer"
              >
                Edit Profile Settings
              </button>
              <button
                onClick={() => setShowProfileModal(false)}
                className="px-5 py-2 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 text-xs font-semibold transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── CRAWLABLE SEO INFORMATIONAL & FAQ SECTIONS FOR INTERNSHIP DNA ── */}
      <section className="w-full mt-20 space-y-12 border-t border-purple-500/20 pt-12 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* What Internship DNA Analyzes */}
          <div className="p-6 sm:p-8 rounded-3xl bg-white/[0.02] border border-white/10 space-y-4">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <BrainCircuit className="text-purple-400" size={20} />
              What Internship DNA Analyzes
            </h2>
            <ul className="space-y-2.5 text-xs sm:text-sm text-gray-300 list-disc list-inside leading-relaxed">
              <li>Technical skills (languages, frameworks & developer tools)</li>
              <li>Verified software engineering projects and code quality</li>
              <li>Resume readiness & academic records</li>
              <li>GitHub profile intelligence & evidence</li>
              <li>Portfolio & web deployment evidence</li>
              <li>Verified technical strengths & domain depth</li>
              <li>Personalized skill gap breakdown</li>
              <li>Targeted recommendations for global & domestic internships</li>
            </ul>
          </div>

          {/* How Internship DNA Helps Students */}
          <div className="p-6 sm:p-8 rounded-3xl bg-white/[0.02] border border-white/10 space-y-4">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <TrendingUp className="text-emerald-400" size={20} />
              How Internship DNA Helps Students
            </h2>
            <p className="text-xs sm:text-sm text-gray-300 leading-relaxed">
              Internship DNA gives students a clear, objective assessment of where their technical skills stand today. By comparing student profiles against industry standards, students can naturally understand which areas need targeted practice—such as building full-stack projects, learning backend APIs, or adding automated unit tests—before applying for competitive internships and campus placements.
            </p>
          </div>
        </div>

        {/* Frequently Asked Questions */}
        <div className="p-6 sm:p-8 rounded-3xl bg-white/[0.02] border border-white/10 space-y-6">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <HelpCircle className="text-cyan-400" size={20} />
            Frequently Asked Questions
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs sm:text-sm">
            <div className="space-y-2">
              <h3 className="font-bold text-purple-300 text-sm">What is Internship DNA?</h3>
              <p className="text-gray-400 leading-relaxed">
                Paperino Internship DNA combines information about your skills, projects, resume and developer profile to create a structured view of your readiness for verified internships and tech opportunities.
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="font-bold text-purple-300 text-sm">How does Internship DNA analyze student skills?</h3>
              <p className="text-gray-400 leading-relaxed">
                Internship DNA evaluates programming languages, frameworks, tools, academic CGPA, certifications, resume details, and verified technical project evidence.
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="font-bold text-purple-300 text-sm">Can Internship DNA analyze GitHub projects?</h3>
              <p className="text-gray-400 leading-relaxed">
                Yes! Internship DNA connects directly with Paperino GitHub Intelligence to inspect code depth, project evidence, and engineering quality from your public GitHub profile.
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="font-bold text-purple-300 text-sm">Can Internship DNA help with internship preparation?</h3>
              <p className="text-gray-400 leading-relaxed">
                Yes, Internship DNA identifies skill gaps, strengths, and role matches so students can improve their technical background before applying for internships and placements.
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="font-bold text-purple-300 text-sm">Does Internship DNA replace professional career advice?</h3>
              <p className="text-gray-400 leading-relaxed">
                No, Internship DNA provides data-driven career analysis and skill recommendations to guide your preparation, but is not a substitute for formal career counseling.
              </p>
            </div>
          </div>
        </div>

        {/* Internal Link Banner */}
        <div className="p-6 rounded-2xl bg-purple-950/20 border border-purple-500/30 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div className="space-y-1">
            <h4 className="font-bold text-white text-sm">Want deeper developer insights into your repositories?</h4>
            <p className="text-gray-400">Explore your public project quality and engineering scores with GitHub Intelligence.</p>
          </div>
          <a href="/github-intelligence" className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold transition-all shrink-0">
            Explore GitHub Intelligence →
          </a>
        </div>
      </section>
    </div>
  );
}
