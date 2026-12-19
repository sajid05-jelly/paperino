"use client";

import { useState } from "react";
import { Calculator, Plus, Trash2, RotateCcw, Activity, Award, ChevronRight, Percent, ArrowRight, Lock } from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";

// SRM Grade Points Mapping
const GRADE_POINTS: Record<string, number> = {
  "O": 10,
  "A+": 9,
  "A": 8,
  "B+": 7,
  "B": 6,
  "C": 5,
  "F": 0,
};

const GRADE_RANGES: Record<string, string> = {
  "O": "91 & Above",
  "A+": "81 & Above",
  "A": "71 & Above",
  "B+": "61 & Above",
  "B": "56 & Above",
  "C": "50 & Above",
  "F": "Below 50",
};

type Subject = {
  id: string;
  name: string;
  credits: number;
  grade: string;
};

type Semester = {
  id: string;
  name: string;
  gpa: number;
};

export default function GPACalculatorPage() {
  const { isAdmin, canAccess, plan } = useAuth();
  const isSemesterAllowed = true || isAdmin || canAccess("semesterCalculator");
  const [activeTab, setActiveTab] = useState<"gpa" | "cgpa" | "semester">("gpa");
  
  // GPA State
  const [subjects, setSubjects] = useState<Subject[]>([
    { id: "1", name: "Subject 1", credits: 3, grade: "A" },
    { id: "2", name: "Subject 2", credits: 4, grade: "O" },
    { id: "3", name: "Subject 3", credits: 3, grade: "A+" }
  ]);

  // CGPA State
  const [semesters, setSemesters] = useState<Semester[]>([
    { id: "1", name: "Semester 1", gpa: 9.2 },
    { id: "2", name: "Semester 2", gpa: 8.8 }
  ]);

  // --- GPA Logic ---
  const addSubject = () => {
    setSubjects([...subjects, { id: Date.now().toString(), name: `Subject ${subjects.length + 1}`, credits: 3, grade: "A" }]);
  };

  const removeSubject = (id: string) => {
    setSubjects(subjects.filter(s => s.id !== id));
  };

  const updateSubject = (id: string, field: keyof Subject, value: any) => {
    setSubjects(subjects.map(s => s.id === id ? { ...s, [field]: value } : s));
  };

  const calculateGPA = () => {
    let totalCredits = 0;
    let totalPoints = 0;
    let hasFailed = false;

    subjects.forEach(sub => {
      const credits = Number(sub.credits) || 0;
      const point = GRADE_POINTS[sub.grade] || 0;
      
      if (sub.grade === "F") hasFailed = true;

      totalCredits += credits;
      totalPoints += (credits * point);
    });

    if (totalCredits === 0) return { gpa: 0, hasFailed };
    return { gpa: Number((totalPoints / totalCredits).toFixed(2)), hasFailed };
  };

  const resetGPA = () => setSubjects([{ id: Date.now().toString(), name: "Subject 1", credits: 3, grade: "A" }]);

  const { gpa, hasFailed: gpaFailed } = calculateGPA();

  // --- CGPA Logic ---
  const addSemester = () => {
    setSemesters([...semesters, { id: Date.now().toString(), name: `Semester ${semesters.length + 1}`, gpa: 9.0 }]);
  };

  const removeSemester = (id: string) => {
    setSemesters(semesters.filter(s => s.id !== id));
  };

  const updateSemester = (id: string, field: keyof Semester, value: any) => {
    setSemesters(semesters.map(s => s.id === id ? { ...s, [field]: value } : s));
  };

  const calculateCGPA = () => {
    if (semesters.length === 0) return 0;
    const totalGPA = semesters.reduce((sum, sem) => sum + (Number(sem.gpa) || 0), 0);
    return Number((totalGPA / semesters.length).toFixed(2));
  };

  const resetCGPA = () => setSemesters([{ id: Date.now().toString(), name: "Semester 1", gpa: 9.0 }]);

  const cgpa = calculateCGPA();

  // --- Semester Calc Logic ---
  const [internal, setInternal] = useState<string>("");
  const [semesterMark, setSemesterMark] = useState<string>("");
  
  const [internalMaxStr, setInternalMaxStr] = useState<string>("60");
  const [semesterMaxStr, setSemesterMaxStr] = useState<string>("75");

  const internalNum = parseFloat(internal) || 0;
  const semesterNum = parseFloat(semesterMark) || 0;
  
  const internalMax = parseFloat(internalMaxStr) || 60;
  const semesterMax = parseFloat(semesterMaxStr) || 75;

  const convertedSemester = semesterMax > 0 ? (semesterNum / semesterMax) * (100 - internalMax) : 0;
  const finalTotal = internalNum + convertedSemester;

  const getSemesterGrade = (total: number) => {
    const t = Math.round(total);
    if (t >= 91) return { grade: "O", color: "text-emerald-700", bg: "bg-emerald-50 border-emerald-200" };
    if (t >= 81) return { grade: "A+", color: "text-emerald-700", bg: "bg-emerald-50 border-emerald-200" };
    if (t >= 71) return { grade: "A", color: "text-[#1E3A2F]", bg: "bg-[#F0F4F2] border-[#1E3A2F]/20" };
    if (t >= 61) return { grade: "B+", color: "text-[#1E3A2F]", bg: "bg-[#F0F4F2] border-[#1E3A2F]/20" };
    if (t >= 56) return { grade: "B", color: "text-[#9E7600]", bg: "bg-[#FEFCE8] border-[#D4AF37]/30" };
    if (t >= 50) return { grade: "C", color: "text-[#9E7600]", bg: "bg-[#FEFCE8] border-[#D4AF37]/30" };
    return { grade: "F", color: "text-red-600", bg: "bg-red-50 border-red-200" };
  };

  const semGradeInfo = getSemesterGrade(finalTotal);
  const isSemValid = internal !== "" && semesterMark !== "" && internalNum <= internalMax && semesterNum <= semesterMax && internalNum >= 0 && semesterNum >= 0;

  return (
    <div className="max-w-5xl mx-auto px-6 py-12 md:py-16 bg-transparent text-[#111827]">
      <div className="text-center mb-12">
        <div className="inline-flex items-center justify-center p-3.5 bg-[#F0F4F2] border border-[#1E3A2F]/15 rounded-2xl mb-5">
          <Calculator size={30} className="text-[#1E3A2F]" />
        </div>
        <h1 className="font-serif text-4xl md:text-5xl text-[#111827] mb-3">SRM Grade Calculator</h1>
        <p className="text-[#52525B] text-base md:text-lg max-w-2xl mx-auto">
          Instantly calculate your SRM GPA and CGPA using the official SRM grade point mapping.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex justify-center mb-8 w-full">
        <div className="bg-[#FFFFFF] border border-[#E5E7EB] p-1 rounded-xl flex flex-col sm:flex-row w-full sm:w-auto gap-1 shadow-xs">
          <button 
            onClick={() => setActiveTab("gpa")}
            className={`px-4 md:px-7 py-2.5 rounded-lg font-medium transition-colors w-full sm:w-auto text-sm cursor-pointer ${activeTab === "gpa" ? "bg-[#1E3A2F] text-white shadow-xs" : "text-[#52525B] hover:text-[#111827] hover:bg-[#FAFAFA]"}`}
          >
            GPA Calculator
          </button>
          <button 
            onClick={() => setActiveTab("cgpa")}
            className={`px-4 md:px-7 py-2.5 rounded-lg font-medium transition-colors w-full sm:w-auto text-sm cursor-pointer ${activeTab === "cgpa" ? "bg-[#1E3A2F] text-white shadow-xs" : "text-[#52525B] hover:text-[#111827] hover:bg-[#FAFAFA]"}`}
          >
            CGPA Calculator
          </button>
          <button 
            onClick={() => setActiveTab("semester")}
            className={`px-4 md:px-7 py-2.5 rounded-lg font-medium transition-colors w-full sm:w-auto text-sm cursor-pointer ${activeTab === "semester" ? "bg-[#1E3A2F] text-white shadow-xs" : "text-[#52525B] hover:text-[#111827] hover:bg-[#FAFAFA]"}`}
          >
            Semester Calculator
          </button>
        </div>
      </div>

      {activeTab === "gpa" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-in fade-in slide-in-from-bottom-5 duration-500">
          
          {/* Main Input Panel */}
          <div className="alpine-feature-card lg:col-span-2 bg-[#FFFFFF] border border-[#E5E7EB] p-6 md:p-8 rounded-2xl shadow-xs">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-serif text-2xl text-[#111827] flex items-center gap-2">
                <Activity className="text-[#1E3A2F]" size={22} /> Semester Subjects
              </h2>
              <button onClick={resetGPA} className="text-xs font-medium text-[#52525B] hover:text-[#111827] flex items-center gap-1.5 bg-[#FAFAFA] border border-[#E5E7EB] px-3 py-1.5 rounded-lg transition-colors cursor-pointer">
                <RotateCcw size={13} /> Reset
              </button>
            </div>

            <div className="space-y-3.5 mb-8">
              {/* Header Row */}
              <div className="hidden md:grid grid-cols-12 gap-4 text-xs font-semibold uppercase tracking-wider text-[#52525B] px-4">
                <div className="col-span-5">Subject Name</div>
                <div className="col-span-3">Credits</div>
                <div className="col-span-3">Grade</div>
                <div className="col-span-1 text-center">Act</div>
              </div>

              {subjects.map((sub, index) => (
                <div key={sub.id} className="grid grid-cols-1 md:grid-cols-12 gap-4 bg-[#FAFAFA] p-4 rounded-xl border border-[#E5E7EB] items-center hover:border-[#1E3A2F]/40 transition-colors">
                  <div className="md:col-span-5 relative">
                    <span className="absolute -left-2 top-1/2 -translate-y-1/2 w-1 h-6 bg-[#1E3A2F] rounded-r-md hidden md:block"></span>
                    <input 
                      type="text" 
                      value={sub.name}
                      onChange={(e) => updateSubject(sub.id, "name", e.target.value)}
                      className="w-full bg-transparent border-b border-[#E5E7EB] pb-1 text-[#111827] text-sm font-medium outline-none focus:border-[#1E3A2F] transition-colors"
                      placeholder={`Subject ${index + 1}`}
                    />
                  </div>
                  <div className="md:col-span-3">
                    <label className="text-xs text-[#52525B] md:hidden block mb-1">Credits</label>
                    <input 
                      type="number" 
                      min="1" max="10"
                      value={sub.credits}
                      onChange={(e) => {
                        const clean = e.target.value.replace(/^0+(?=\d)/, '');
                        e.target.value = clean;
                        updateSubject(sub.id, "credits", Number(clean) || 0);
                      }}
                      className="w-full bg-[#FFFFFF] border border-[#E5E7EB] rounded-lg px-3 py-2 text-[#111827] text-sm outline-none focus:border-[#1E3A2F]"
                    />
                  </div>
                  <div className="md:col-span-3">
                    <label className="text-xs text-[#52525B] md:hidden block mb-1">Grade</label>
                    <select 
                      value={sub.grade}
                      onChange={(e) => updateSubject(sub.id, "grade", e.target.value)}
                      className="w-full bg-[#FFFFFF] border border-[#E5E7EB] rounded-lg px-3 py-2 text-[#111827] text-sm outline-none focus:border-[#1E3A2F] cursor-pointer"
                    >
                      {Object.keys(GRADE_POINTS).map(g => (
                        <option key={g} value={g}>{g} ({GRADE_RANGES[g]})</option>
                      ))}
                    </select>
                  </div>
                  <div className="md:col-span-1 flex justify-center mt-2 md:mt-0">
                    <button 
                      onClick={() => removeSubject(sub.id)}
                      disabled={subjects.length === 1}
                      className="text-[#52525B] hover:text-red-600 disabled:opacity-30 transition-colors p-2 rounded-full hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <button 
              onClick={addSubject}
              className="w-full py-3.5 border border-dashed border-[#E5E7EB] rounded-xl text-[#1E3A2F] hover:border-[#1E3A2F] hover:bg-[#F0F4F2] transition-all flex items-center justify-center gap-2 font-medium text-sm cursor-pointer"
            >
              <Plus size={18} /> Add Another Subject
            </button>
          </div>

          {/* Results Panel */}
          <div className="lg:col-span-1">
            <div className="alpine-feature-card bg-[#FFFFFF] border border-[#E5E7EB] p-8 rounded-2xl border-t-4 border-t-[#1E3A2F] sticky top-24 shadow-xs">
              <h3 className="font-serif text-2xl text-[#111827] mb-6 flex items-center gap-2">
                <Award className="text-[#D4AF37]" size={20} /> Live Results
              </h3>
              
              <div className="flex flex-col items-center justify-center py-6">
                <div className={`w-40 h-40 rounded-full border-4 flex items-center justify-center bg-[#FAFAFA] ${gpaFailed ? 'border-red-300' : 'border-[#1E3A2F]'}`}>
                  <div className="text-center">
                    <span className={`font-serif text-5xl block ${gpaFailed ? 'text-red-600' : 'text-[#111827]'}`}>
                      {gpa.toFixed(2)}
                    </span>
                    <span className="text-[#52525B] text-xs font-semibold uppercase tracking-wider mt-1 block">GPA</span>
                  </div>
                </div>
              </div>

              <div className="space-y-3 mt-4">
                <div className="flex justify-between items-center p-3.5 bg-[#FAFAFA] border border-[#E5E7EB] rounded-xl text-sm">
                  <span className="text-[#52525B]">Total Credits</span>
                  <span className="text-[#111827] font-semibold">{subjects.reduce((sum, sub) => sum + (Number(sub.credits) || 0), 0)}</span>
                </div>
                <div className="flex justify-between items-center p-3.5 bg-[#FAFAFA] border border-[#E5E7EB] rounded-xl text-sm">
                  <span className="text-[#52525B]">Percentage Eqv.</span>
                  <span className="text-[#111827] font-semibold">{(gpa * 10).toFixed(1)}%</span>
                </div>
                
                {gpaFailed && (
                  <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-center">
                    <p className="text-red-600 text-xs font-semibold flex items-center justify-center gap-2">
                      <Activity size={16} /> Arrear / Failed Subject Detected
                    </p>
                  </div>
                )}
                {!gpaFailed && gpa >= 9.0 && (
                  <div className="p-3.5 bg-[#F0F4F2] border border-[#1E3A2F]/20 rounded-xl text-center">
                    <p className="text-[#1E3A2F] text-xs font-semibold flex items-center justify-center gap-2">
                      <Award size={16} className="text-[#D4AF37]" /> Excellent Academic Standing!
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === "cgpa" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-in fade-in slide-in-from-bottom-5 duration-500">
          <div className="alpine-feature-card lg:col-span-2 bg-[#FFFFFF] border border-[#E5E7EB] p-6 md:p-8 rounded-2xl shadow-xs">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-serif text-2xl text-[#111827] flex items-center gap-2">
                <Activity className="text-[#1E3A2F]" size={22} /> All Semesters
              </h2>
              <button onClick={resetCGPA} className="text-xs font-medium text-[#52525B] hover:text-[#111827] flex items-center gap-1.5 bg-[#FAFAFA] border border-[#E5E7EB] px-3 py-1.5 rounded-lg transition-colors cursor-pointer">
                <RotateCcw size={13} /> Reset
              </button>
            </div>

            <div className="space-y-3.5 mb-8">
              {semesters.map((sem, index) => (
                <div key={sem.id} className="flex flex-col md:flex-row gap-4 bg-[#FAFAFA] p-4 rounded-xl border border-[#E5E7EB] items-center hover:border-[#1E3A2F]/40 transition-colors">
                  <div className="w-full md:w-1/2 relative">
                    <span className="absolute -left-2 top-1/2 -translate-y-1/2 w-1 h-6 bg-[#1E3A2F] rounded-r-md hidden md:block"></span>
                    <input 
                      type="text" 
                      value={sem.name}
                      onChange={(e) => updateSemester(sem.id, "name", e.target.value)}
                      className="w-full bg-transparent border-b border-[#E5E7EB] pb-1 text-[#111827] text-sm font-medium outline-none focus:border-[#1E3A2F] transition-colors"
                      placeholder={`Semester ${index + 1}`}
                    />
                  </div>
                  <div className="w-full md:w-1/2 flex items-center gap-4">
                    <div className="flex-1 relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#52525B] text-xs font-semibold uppercase">GPA:</span>
                      <input 
                        type="number" 
                        step="0.01" min="0" max="10"
                        value={sem.gpa}
                        onChange={(e) => {
                          const clean = e.target.value.replace(/^0+(?=\d)/, '');
                          e.target.value = clean;
                          updateSemester(sem.id, "gpa", Number(clean) || 0);
                        }}
                        className="w-full bg-[#FFFFFF] border border-[#E5E7EB] rounded-lg pl-12 pr-3 py-2 text-[#111827] text-sm outline-none focus:border-[#1E3A2F] font-semibold"
                      />
                    </div>
                    <button 
                      onClick={() => removeSemester(sem.id)}
                      disabled={semesters.length === 1}
                      className="text-[#52525B] hover:text-red-600 disabled:opacity-30 transition-colors p-2 rounded-full hover:bg-red-50 flex-shrink-0 cursor-pointer"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <button 
              onClick={addSemester}
              className="w-full py-3.5 border border-dashed border-[#E5E7EB] rounded-xl text-[#1E3A2F] hover:border-[#1E3A2F] hover:bg-[#F0F4F2] transition-all flex items-center justify-center gap-2 font-medium text-sm cursor-pointer"
            >
              <Plus size={18} /> Add Another Semester
            </button>
          </div>

          <div className="lg:col-span-1">
            <div className="alpine-feature-card bg-[#FFFFFF] border border-[#E5E7EB] p-8 rounded-2xl border-t-4 border-t-[#1E3A2F] sticky top-24 shadow-xs">
              <h3 className="font-serif text-2xl text-[#111827] mb-6 flex items-center gap-2">
                <Award className="text-[#D4AF37]" size={20} /> Final CGPA
              </h3>
              
              <div className="flex flex-col items-center justify-center py-6">
                <div className="w-40 h-40 rounded-full border-4 border-[#1E3A2F] flex items-center justify-center bg-[#FAFAFA]">
                  <div className="text-center">
                    <span className="font-serif text-5xl block text-[#111827]">
                      {cgpa.toFixed(2)}
                    </span>
                    <span className="text-[#52525B] text-xs font-semibold uppercase tracking-wider mt-1 block">CGPA</span>
                  </div>
                </div>
              </div>

              <div className="space-y-3 mt-4">
                <div className="flex justify-between items-center p-3.5 bg-[#FAFAFA] border border-[#E5E7EB] rounded-xl text-sm">
                  <span className="text-[#52525B]">Total Semesters</span>
                  <span className="text-[#111827] font-semibold">{semesters.length}</span>
                </div>
                <div className="flex justify-between items-center p-3.5 bg-[#FAFAFA] border border-[#E5E7EB] rounded-xl text-sm">
                  <span className="text-[#52525B]">Percentage Eqv.</span>
                  <span className="text-[#111827] font-semibold">{(cgpa * 10).toFixed(1)}%</span>
                </div>
                
                {cgpa >= 9.0 && (
                  <div className="p-3.5 bg-[#F0F4F2] border border-[#1E3A2F]/20 rounded-xl text-center">
                    <p className="text-[#1E3A2F] text-xs font-semibold flex items-center justify-center gap-2">
                      <Award size={16} className="text-[#D4AF37]" /> First Class with Distinction!
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
      {activeTab === "semester" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-in fade-in slide-in-from-bottom-5 duration-500">
          {/* Input Section */}
          <div className="bg-[#FFFFFF] border border-[#E5E7EB] p-8 rounded-2xl shadow-xs">
            <h2 className="font-serif text-2xl text-[#111827] mb-6">Enter Marks</h2>
            
            <div className="space-y-6">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-medium text-[#111827]">
                    Internal Mark
                  </label>
                  <div className="flex items-center gap-2 text-xs text-[#52525B]">
                    <span>Max:</span>
                    <input
                      type="number"
                      min="1"
                      value={internalMaxStr}
                      onChange={(e) => {
                        const clean = e.target.value.replace(/^0+(?=\d)/, '');
                        e.target.value = clean;
                        setInternalMaxStr(clean);
                      }}
                      className="w-16 bg-[#FAFAFA] border border-[#E5E7EB] rounded px-2 py-1 text-[#111827] outline-none focus:border-[#1E3A2F]"
                    />
                  </div>
                </div>
                <div className="relative">
                  <input
                    type="number"
                    min="0"
                    max={internalMax}
                    value={internal}
                    onChange={(e) => {
                      const clean = e.target.value.replace(/^0+(?=\d)/, '');
                      e.target.value = clean;
                      setInternal(clean);
                    }}
                    placeholder={`e.g. ${Math.round(internalMax * 0.75)}`}
                    className="w-full bg-[#FAFAFA] border border-[#E5E7EB] rounded-xl p-4 text-[#111827] outline-none focus:border-[#1E3A2F] transition-colors text-lg"
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[#52525B] font-medium">/ {internalMax}</span>
                </div>
                {internalNum > internalMax && <p className="text-red-600 text-sm mt-2">Cannot exceed {internalMax}</p>}
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-medium text-[#111827]">
                    Semester Exam Mark
                  </label>
                  <div className="flex items-center gap-2 text-xs text-[#52525B]">
                    <span>Max:</span>
                    <input
                      type="number"
                      min="1"
                      value={semesterMaxStr}
                      onChange={(e) => {
                        const clean = e.target.value.replace(/^0+(?=\d)/, '');
                        e.target.value = clean;
                        setSemesterMaxStr(clean);
                      }}
                      className="w-16 bg-[#FAFAFA] border border-[#E5E7EB] rounded px-2 py-1 text-[#111827] outline-none focus:border-[#1E3A2F]"
                    />
                  </div>
                </div>
                <div className="relative">
                  <input
                    type="number"
                    min="0"
                    max={semesterMax}
                    value={semesterMark}
                    onChange={(e) => {
                      const clean = e.target.value.replace(/^0+(?=\d)/, '');
                      e.target.value = clean;
                      setSemesterMark(clean);
                    }}
                    placeholder={`e.g. ${Math.round(semesterMax * 0.8)}`}
                    className="w-full bg-[#FAFAFA] border border-[#E5E7EB] rounded-xl p-4 text-[#111827] outline-none focus:border-[#1E3A2F] transition-colors text-lg"
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[#52525B] font-medium">/ {semesterMax}</span>
                </div>
                {semesterNum > semesterMax && <p className="text-red-600 text-sm mt-2">Cannot exceed {semesterMax}</p>}
              </div>
            </div>
          </div>

          {/* Results Section */}
          <div className={`bg-[#FFFFFF] border border-[#E5E7EB] p-8 rounded-2xl flex flex-col justify-center relative overflow-hidden transition-opacity duration-300 shadow-xs ${isSemValid ? 'opacity-100' : 'opacity-60'}`}>
            {!isSemValid && (
              <div className="absolute inset-0 z-10 bg-white/75 backdrop-blur-[2px] flex items-center justify-center rounded-2xl">
                <p className="text-[#111827] font-medium bg-[#FFFFFF] border border-[#E5E7EB] px-5 py-2.5 rounded-full text-sm shadow-xs">Enter valid marks to see result</p>
              </div>
            )}

            <h2 className="font-serif text-2xl text-[#111827] mb-8">Calculation Result</h2>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-[#FAFAFA] rounded-xl border border-[#E5E7EB]">
                <div className="flex items-center gap-3">
                  <Percent size={18} className="text-[#1E3A2F]" />
                  <span className="text-[#52525B] text-sm">Converted Semester</span>
                </div>
                <div className="text-right">
                  <span className="text-2xl font-bold text-[#111827]">{convertedSemester.toFixed(2)}</span>
                  <span className="text-sm text-[#52525B] ml-1">/ {100 - internalMax}</span>
                </div>
              </div>

              <div className="flex items-center justify-center">
                <ArrowRight className="text-[#52525B] rotate-90 md:rotate-0" size={18} />
              </div>

              <div className="flex items-center justify-between p-4 bg-[#FAFAFA] rounded-xl border border-[#E5E7EB]">
                <div className="flex items-center gap-3">
                  <Calculator size={18} className="text-[#1E3A2F]" />
                  <span className="text-[#52525B] text-sm">Final Total Mark</span>
                </div>
                <div className="text-right">
                  <span className="text-3xl font-bold text-[#111827]">{finalTotal.toFixed(2)}</span>
                  <span className="text-sm text-[#52525B] ml-1">/ 100</span>
                </div>
              </div>

              <div className={`mt-4 p-6 rounded-xl border text-center flex flex-col items-center gap-2 ${semGradeInfo.bg}`}>
                <Award size={28} className={semGradeInfo.color} />
                <span className="text-[#52525B] text-xs font-semibold uppercase tracking-wider">Final Grade</span>
                <span className={`font-serif text-5xl ${semGradeInfo.color}`}>{semGradeInfo.grade}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Educational SRM Grading Guide */}
      <section className="alpine-feature-card w-full max-w-6xl mx-auto mt-14 bg-[#FFFFFF] p-6 md:p-8 rounded-2xl border border-[#E5E7EB] space-y-5 shadow-xs">
        <h2 className="font-serif text-2xl md:text-3xl text-[#111827]">How SRM GPA &amp; CGPA Calculation Works</h2>
        <p className="text-sm text-[#52525B] leading-relaxed">
          SRM Institute of Science and Technology calculates Semester Grade Point Average (SGPA) using a credit-weighted average across all registered courses: multiply each subject&apos;s grade point by its credit value, sum those products, and divide by total credits attempted in that semester.
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2.5 text-center text-xs">
          {[
            { g: "O", p: "10", r: "91–100" },
            { g: "A+", p: "9", r: "81–90" },
            { g: "A", p: "8", r: "71–80" },
            { g: "B+", p: "7", r: "61–70" },
            { g: "B", p: "6", r: "56–60" },
            { g: "C", p: "5", r: "50–55" },
            { g: "F / Ab", p: "0", r: "< 50" },
          ].map((item) => (
            <div key={item.g} className="p-3 rounded-xl bg-[#FAFAFA] border border-[#E5E7EB]">
              <div className="font-bold text-[#1E3A2F] text-sm">{item.g} ({item.p})</div>
              <div className="text-[#52525B] mt-0.5">{item.r} Marks</div>
            </div>
          ))}
        </div>
        <p className="text-xs text-[#52525B]">
          Need study strategies? Read our step-by-step guide on{" "}
          <Link href="/blog/how-to-score-9-cgpa-in-srm" className="text-[#1E3A2F] hover:text-[#B8890D] underline font-medium">
            How to Score 9+ CGPA in SRM University
          </Link>.
        </p>
      </section>
    </div>
  );
}