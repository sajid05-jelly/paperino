"use client";

import { useState, useRef, useEffect } from "react";
import { Upload, FileText, Activity, AlertTriangle, Loader2, FileSearch, Target, Repeat, Flame, X, Zap, Lock } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { auth } from "@/lib/firebase";
import { getIdToken } from "firebase/auth";
import AICreditsDisplay from "@/components/AICreditsDisplay";
import { usePlanGate } from "@/context/PlanGateContext";

import PremiumAiGate from "@/components/PremiumAiGate";

function PYQPredictorPageInner() {
  const { plan, user, isAdmin } = useAuth();
  const { showLimitGate, showPlanGate } = usePlanGate();
  const [files, setFiles] = useState<File[]>([]);
  const [subject, setSubject] = useState<string>("");
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState("");
  const [ocrActive, setOcrActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (result && resultsRef.current) {
      resultsRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [result]);

  
  useEffect(() => {
    if (!isAdmin && plan === "free") {
      showPlanGate("PYQ Analyzer", "plus", "Upgrade to Plus to access PYQ Analyzer.");
    }
  }, [isAdmin, plan, showPlanGate]);

  if (!isAdmin && plan === "free") {
    return (
      <div className="w-full min-h-screen relative flex flex-col items-center justify-center overflow-hidden bg-transparent text-[#111827] py-16 px-6">
        {/* Background Gradients */}
        <div style={{ position: "absolute", top: "-10%", left: "-5%", width: "600px", height: "600px", background: "radial-gradient(circle, rgba(30,58,47,0.06) 0%, transparent 70%)", borderRadius: "50%", filter: "blur(60px)" }} />
        <div style={{ position: "absolute", top: "40%", right: "-10%", width: "500px", height: "500px", background: "radial-gradient(circle, rgba(76,29,149,0.10) 0%, transparent 70%)", borderRadius: "50%", filter: "blur(80px)" }} />
        
        <div className="relative z-10 max-w-4xl w-full space-y-10 animate-in fade-in slide-in-from-bottom-5 duration-700">
          <div className="text-center max-w-xl mx-auto">
            <div className="mx-auto w-20 h-20 bg-[#F0F4F2] rounded-full flex items-center justify-center mb-6 border border-[#E5E7EB]">
              <Lock className="w-10 h-10 text-[#1E3A2F]" />
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold text-[#111827] mb-4">Previous Year Question Paper (PYQ) Analyzer</h1>
            <p className="text-[#52525B] mb-6 text-base sm:text-lg leading-relaxed">
              Upload up to 5 past university question papers (PDFs) and get Smart topic clustering, repeated question detection, module weightage analysis, and focused exam revision priorities.
            </p>
            <p className="text-sm text-[#52525B] mb-6">Interactive upload &amp; pattern analysis is available on Paperino Plus and above.</p>
            <button 
              onClick={() => showPlanGate("PYQ Analyzer", "plus", "Upgrade to Plus to access PYQ Analyzer.")}
              className="px-8 py-3.5 bg-[#1E3A2F]  rounded-xl font-bold text-white shadow-sm transition-all hover:scale-105 cursor-pointer"
            >
              Upgrade Plan
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="p-6 rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB]">
              <Repeat className="w-6 h-6 text-[#1E3A2F] mb-3" />
              <h2 className="text-base font-bold text-[#111827] mb-2">Repeated Question Detection</h2>
              <p className="text-xs text-[#52525B] leading-relaxed">
                Cross-compares multiple semesters of SRM question papers to highlight high-frequency 8-mark and 15-mark concepts.
              </p>
            </div>
            <div className="p-6 rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB]">
              <Target className="w-6 h-6 text-[#1E3A2F] mb-3" />
              <h2 className="text-base font-bold text-[#111827] mb-2">Unit Weightage Breakdown</h2>
              <p className="text-xs text-[#52525B] leading-relaxed">
                Breaks down question distribution unit by unit so you can prioritize high-scoring derivations and core theory first.
              </p>
            </div>
            <div className="p-6 rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB]">
              <FileSearch className="w-6 h-6 text-[#1E3A2F] mb-3" />
              <h2 className="text-base font-bold text-[#111827] mb-2">OCR Support for Scanned PDFs</h2>
              <p className="text-xs text-[#52525B] leading-relaxed">
                Extracts text cleanly from both typed and scanned exam PDFs before running structured exam pattern analysis.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files) {
      handleFilesChange(Array.from(e.dataTransfer.files));
    }
  };

  const handleFilesChange = (selectedFiles: File[]) => {
    setError("");
    const validFiles = selectedFiles.filter(f => f.type === "application/pdf");
    
    if (validFiles.length === 0) {
      setError("Please upload PDF files only.");
      return;
    }
    
    if (files.length + validFiles.length > 5) {
      setError("You can only upload a maximum of 5 PDFs at once.");
      return;
    }

    setFiles(prev => [...prev, ...validFiles]);
  };

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const performClientOCR = async (pdfFiles: File[]) => {
    setOcrActive(true);
    let fullText = "";
    
    try {
      const pdfjsLib = await import('pdfjs-dist');
      pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;
      const Tesseract = (await import('tesseract.js')).default;
      
      for (let i = 0; i < pdfFiles.length; i++) {
        const file = pdfFiles[i];
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        
        for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
          const page = await pdf.getPage(pageNum);
          const viewport = page.getViewport({ scale: 2.0 });
          
          const canvas = document.createElement('canvas');
          const context = canvas.getContext('2d');
          canvas.height = viewport.height;
          canvas.width = viewport.width;
          
          await page.render({ canvasContext: context!, viewport: viewport } as any).promise;
          
          const { data: { text } } = await Tesseract.recognize(canvas, 'eng');
          fullText += `\n\n--- EXAM PAPER ${i + 1} (${file.name}) PAGE ${pageNum} ---\n\n` + text;
        }
      }
    } catch (e: any) {
      console.error("OCR Failed:", e);
      throw new Error("Failed to run OCR on image PDF.");
    } finally {
      setOcrActive(false);
    }
    return fullText;
  };

  const analyzePYQs = async (ocrTextFallback?: string) => {
    if (files.length === 0) {
      setError("Please upload at least one PYQ PDF.");
      return;
    }
    if (!subject.trim()) {
      setError("Please enter the subject name.");
      return;
    }

    if (!ocrTextFallback) {
      setLoading(true);
      setError("");
      setOcrActive(false);
    }

    const formData = new FormData();
    if (ocrTextFallback) {
      formData.append("extractedText", ocrTextFallback);
    } else {
      files.forEach(f => formData.append("files", f));
    }
    formData.append("subject", subject);

    try {
      const firebaseUser = auth.currentUser;
      const idToken = firebaseUser ? await getIdToken(firebaseUser) : null;
      if (!idToken) {
        setError("Please log in to use the PYQ Predictor.");
        setLoading(false);
        return;
      }

      const url = "/api/pyq";
      const response = await fetch(url, {
        method: "POST",
        headers: { "Authorization": `Bearer ${idToken}` },
        body: formData,
      });

      const data = await response.json();

      if (response.status === 401) {
        throw new Error("Please log in to use the PYQ Predictor.");
      }
      if (response.status === 429) {
        if (data.limit !== undefined && data.plan) {
          showLimitGate("PYQ Analyzer", data.plan, data.limit);
          setLoading(false);
          return;
        }
        throw new Error(data.error || "Monthly limit reached.");
      }
      if (!response.ok) {
        if (data.errorType === "NEEDS_OCR" && !ocrTextFallback) {
          const extracted = await performClientOCR(files);
          if (extracted.trim().length > 10) {
            return await analyzePYQs(extracted);
          } else {
            throw new Error("OCR could not extract readable text from these images.");
          }
        }
        throw new Error(data.error || "Failed to analyze PYQs.");
      }

      setResult(data);
      setLoading(false);
    } catch (err: any) {
      setError(err.message);
      setLoading(false);
      setOcrActive(false);
    }
  };

  const getHeatmapColor = (score: number) => {
    if (score >= 80) return "bg-red-500 shadow-sm";
    if (score >= 60) return "bg-orange-500 shadow-sm";
    if (score >= 40) return "bg-yellow-500 shadow-sm";
    return "bg-[rgb(var(--accent-rgb))] shadow-sm";
  };

  const getHeatmapTextColor = (score: number) => {
    if (score >= 80) return "text-red-600";
    if (score >= 60) return "text-orange-400";
    if (score >= 40) return "text-yellow-400";
    return "text-[#1E3A2F]";
  };

  return (
    <div className="w-full min-h-screen relative overflow-hidden bg-transparent text-[#111827]">
      {/* ── Main Content ── */}
      <div className="relative z-10">
        {!result ? (
          <div className="max-w-4xl mx-auto px-6 py-12 md:py-20 animate-in fade-in slide-in-from-bottom-10 duration-500">
            
            {/* ── Hero Section ── */}
            <div className="text-center mb-12">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#52525B] mb-3.5">
                Paperino Labs · Question Pattern Analyzer
              </p>

              <h1 className="font-serif text-4xl md:text-5xl lg:text-6xl text-[#111827] mb-4 leading-tight tracking-tight">
                Previous Year Exam{" "}
                <span className="italic inline-block pr-1.5 bg-[linear-gradient(120deg,#A67C00_0%,#E3B92B_32%,#F7D959_50%,#C89A0E_68%,#E8C33C_86%,#997000_100%)] bg-clip-text text-transparent">
                  Pattern Analyzer
                </span>
              </h1>
              <p className="text-[#52525B] text-base md:text-lg max-w-2xl mx-auto mb-5 leading-relaxed">
                Predict important units, repeated questions, and high-probability exam topics using previous year papers.
              </p>

              <AICreditsDisplay tool="pyq" />
            </div>

            {/* ── Upload Card ── */}
            <div className={`relative rounded-2xl overflow-hidden transition-all duration-300 bg-[#FFFFFF] border shadow-xs ${loading ? 'border-[#1E3A2F]' : 'border-[#E5E7EB]'}`}>
              <div className="relative z-10 p-6 md:p-10">
                <div className="flex items-center gap-2.5 mb-7 pb-4 border-b border-[#E5E7EB]">
                  <FileText size={16} className="text-[#1E3A2F]" />
                  <span className="text-xs uppercase tracking-[0.14em] text-[#1E3A2F] font-semibold">Paper Analysis Console</span>
                </div>

                {/* Subject Input */}
                <div className="mb-8">
                  <label className="block text-sm font-semibold text-[#1E3A2F] mb-3 flex items-center gap-2">
                    <FileText size={14} className="text-[#1E3A2F]" />
                    Subject Name
                  </label>
                  <input 
                    type="text"
                    placeholder="e.g. Data Structures, Computer Networks"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full bg-[#FAFAFA] border border-[#E5E7EB] rounded-2xl p-4 text-[#111827] outline-none focus:border-[#1E3A2F] focus:shadow-sm transition-all duration-300 backdrop-blur-md placeholder:text-[#52525B] hover:border-[#1E3A2F] text-[15px]"
                  />
                </div>

                {/* Upload Zone */}
                <div className="mb-8">
                  <label className="block text-sm font-semibold text-[#1E3A2F] mb-3 flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <Upload size={14} className="text-[#1E3A2F]" />
                      Upload PYQs (Max 5 PDFs)
                    </span>
                    <span className="text-xs text-[#52525B] bg-[#FAFAFA] px-2.5 py-1 rounded-full border border-[#E5E7EB]">{files.length}/5 files selected</span>
                  </label>
                  <div 
                    className={`border-2 border-dashed rounded-2xl p-6 md:p-10 text-center transition-all duration-300 cursor-pointer backdrop-blur-sm ${
                      isDragging ? 'border-violet-500/60 bg-[#F0F4F2] shadow-[inset_0_0_40px_rgba(212,175,55,0.12)]' : 
                      'border-[#E5E7EB] hover:border-[#1E3A2F] hover:bg-[#FAFAFA]'
                    }`}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      onChange={(e) => {
                        if (e.target.files) handleFilesChange(Array.from(e.target.files));
                        if (fileInputRef.current) fileInputRef.current.value = '';
                      }}
                      accept=".pdf" 
                      multiple
                      className="hidden" 
                    />
                    
                    <div className="flex flex-col items-center">
                      <div className="w-16 h-16 rounded-full bg-[#1E3A2F]/15 border border-[#E5E7EB] flex items-center justify-center text-[#1E3A2F] mb-4 shadow-sm">
                        <Upload size={28} />
                      </div>
                      <p className="text-[#111827] font-semibold mb-1">Drag & Drop your PDFs here</p>
                      <p className="text-[#52525B] text-sm">Or click to browse files</p>
                    </div>
                  </div>

                  {/* File List */}
                  {files.length > 0 && (
                    <div className="mt-4 space-y-2">
                      {files.map((f, idx) => (
                        <div key={idx} className="flex items-center justify-between bg-[#FFFFFF] border border-[rgba(var(--primary-rgb),0.1)] p-3.5 rounded-xl backdrop-blur-md hover:bg-[#FAFAFA] transition-all duration-200 group">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-[#F0F4F2] flex items-center justify-center">
                              <FileText size={16} className="text-[#1E3A2F]" />
                            </div>
                            <span className="text-sm text-[#52525B] truncate max-w-[200px] sm:max-w-xs">{f.name}</span>
                          </div>
                          <button 
                            onClick={() => removeFile(idx)}
                            className="text-[#52525B] hover:text-red-600 transition-colors p-1 rounded-lg hover:bg-red-500/10"
                          >
                            <X size={16} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {error && (
                    <div className="mt-4 flex items-center gap-2.5 text-red-600 text-sm bg-red-500/[0.06] border border-red-500/15 rounded-xl px-4 py-3">
                      <AlertTriangle size={16} className="shrink-0" /> {error}
                    </div>
                  )}
                </div>

                {/* Analyze Button */}
                <button 
                  onClick={() => analyzePYQs()}
                  disabled={files.length === 0 || !subject || loading}
                  className="w-full group relative disabled:opacity-40 disabled:cursor-not-allowed text-[#111827] font-bold py-4 rounded-2xl flex items-center justify-center gap-2.5 transition-all duration-300 overflow-hidden shadow-sm hover:shadow-sm active:scale-[0.98]"
                  style={{}}
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/10 to-white/0 translate-x-[-200%] group-hover:translate-x-[200%] transition-transform duration-700 ease-in-out" />
                  {loading ? (
                    <>
                      <Loader2 className="animate-spin relative z-10" size={20} />
                      <span className="relative z-10">
                        {ocrActive ? "Extracting text using OCR..." : "Cross-referencing question papers..."}
                      </span>
                    </>
                  ) : (
                    <>

                      <span className="relative z-10">Predict Exam Questions</span>
                    </>
                  )}
                </button>

                {/* Loading state details */}
                {loading && (
                  <div className="mt-6 flex items-center justify-center gap-3 text-[rgba(var(--primary-rgb),0.6)] text-xs">
                    <div className="flex gap-1">
                      <div className="w-1.5 h-1.5 rounded-full bg-[rgb(var(--primary-rgb))] animate-bounce" />
                      <div className="w-1.5 h-1.5 rounded-full bg-[rgb(var(--primary-rgb))] animate-bounce [animation-delay:0.15s]" />
                      <div className="w-1.5 h-1.5 rounded-full bg-[rgb(var(--primary-rgb))] animate-bounce [animation-delay:0.3s]" />
                    </div>
                    <span>{ocrActive ? "Running optical character recognition on each page..." : "Deep analysis in progress - scanning patterns across papers..."}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          /* ═══════════════ Results View - Mission Control Dashboard ═══════════════ */
          <div ref={resultsRef} className="w-full max-w-6xl mx-auto px-6 animate-in fade-in slide-in-from-bottom-10 duration-700 pt-8 pb-16">
            
            {/* ── Dashboard Header ── */}
            <div className="flex flex-col md:flex-row md:items-center justify-between mb-10 gap-5">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <div className="relative">
                    <div className="absolute inset-0 rounded-xl bg-[rgba(var(--primary-rgb),0.2)] blur-[10px]" />
                    <div className="relative w-10 h-10 rounded-xl bg-gradient-to-br from-[rgba(var(--primary-rgb),0.2)] to-[rgba(var(--accent-rgb),0.2)] backdrop-blur-xl border border-[#E5E7EB] flex items-center justify-center">
                      <FileSearch size={20} className="text-[#1E3A2F]" />
                    </div>
                  </div>
                  <h2 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-white via-[rgb(var(--primary-rgb))] to-[rgb(var(--accent-rgb))] bg-clip-text text-transparent">
                    Exam Prediction Analysis
                  </h2>
                </div>
                <p className="text-[#52525B] mt-2 ml-[52px]">
                  Subject: <strong className="text-[#1E3A2F]">{subject}</strong> • Scanned <strong className="text-[#111827]">{files.length}</strong> PYQ Papers
                </p>
              </div>
              <button 
                onClick={() => { setResult(null); setFiles([]); setSubject(""); }}
                className="text-[#52525B] hover:text-[#B8890D] transition-all duration-200 flex items-center justify-center gap-2 text-sm bg-[#FAFAFA] backdrop-blur-md px-6 py-3 rounded-full hover:bg-[#F0F4F2] border border-[#E5E7EB] hover:border-[#E5E7EB] hover:shadow-sm"
              >
                <FileSearch size={14} />
                Analyze New Subject
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              
              {/* ── Left Column: Heatmap & Topics ── */}
              <div className="lg:col-span-1 space-y-8">
                
                {/* Unit Heatmap */}
                <div className="relative group rounded-3xl overflow-hidden transition-all duration-300 hover:shadow-sm">
                  <div className="absolute inset-0 bg-[#FFFFFF] backdrop-blur-xl" />
                  <div className="absolute inset-0 rounded-3xl border border-[#E5E7EB] group-hover:border-[rgba(var(--primary-rgb),0.15)] transition-colors duration-300" />
                  <div className="relative z-10 p-6">
                    <h3 className="text-xl font-bold text-[#111827] mb-6 flex items-center gap-2.5 border-b border-[#E5E7EB] pb-4">
                      <div className="w-8 h-8 rounded-lg bg-[#F0F4F2] border border-[#E5E7EB] flex items-center justify-center">
                        <Target size={16} className="text-[#B8890D]" />
                      </div>
                      <span>Unit Weightage Heatmap</span>
                    </h3>
                    <div className="space-y-5">
                      {result.unitWeightage?.sort((a:any,b:any) => b.score - a.score).map((unit: any, i: number) => (
                        <div key={i}>
                          <div className="flex justify-between mb-1.5">
                            <span className="text-sm font-medium text-[#52525B]">{unit.unit}</span>
                            <span className={`text-sm font-bold ${getHeatmapTextColor(unit.score)}`}>
                              {unit.score}%
                            </span>
                          </div>
                          <div className="w-full bg-[#FAFAFA] h-2.5 rounded-full overflow-hidden shadow-inner">
                            <div 
                              className={`h-full rounded-full transition-all duration-1000 ${getHeatmapColor(unit.score)}`} 
                              style={{ width: `${unit.score}%` }}
                            ></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Important Topics */}
                <div className="relative group rounded-3xl overflow-hidden transition-all duration-300 hover:shadow-sm">
                  <div className="absolute inset-0 bg-[#FFFFFF] backdrop-blur-xl" />
                  <div className="absolute inset-0 rounded-3xl border border-[#E5E7EB] group-hover:border-[rgba(var(--primary-rgb),0.15)] transition-colors duration-300" />
                  <div className="relative z-10 p-6">
                    <h3 className="text-xl font-bold text-[#111827] mb-6 flex items-center gap-2.5 border-b border-[#E5E7EB] pb-4">
                      <div className="w-8 h-8 rounded-lg bg-[#F0F4F2] flex items-center justify-center">
                        <Target size={16} className="text-[#1E3A2F]" />
                      </div>
                      <span>Critical Topics</span>
                    </h3>
                    <div className="space-y-3">
                      {result.importantTopics?.map((topic: any, i: number) => (
                        <div key={i} className="p-4 bg-[rgba(var(--primary-rgb),0.05)] border border-[rgba(var(--primary-rgb),0.15)] rounded-xl hover:bg-[rgba(var(--primary-rgb),0.08)] hover:border-[rgba(var(--primary-rgb),0.25)] transition-all duration-200">
                          <h4 className="font-bold text-[#1E3A2F] mb-1.5 text-sm">{topic.topic}</h4>
                          <p className="text-xs text-[#52525B] leading-relaxed">{topic.reason}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

              </div>

              {/* ── Right Column: Questions ── */}
              <div className="lg:col-span-2 space-y-8">
                
                {/* Most Important Questions */}
                <div className="relative group rounded-3xl overflow-hidden transition-all duration-300 hover:shadow-sm">
                  <div className="absolute inset-0 bg-[#FFFFFF] backdrop-blur-xl" />
                  <div className="absolute inset-0 rounded-3xl border border-[#E5E7EB] group-hover:border-rose-500/15 transition-colors duration-300" />
                  <div className="relative z-10 p-8">
                    <h3 className="text-2xl font-bold text-[#111827] mb-6 flex items-center gap-2.5 border-b border-[#E5E7EB] pb-4">
                      <div className="w-9 h-9 rounded-lg bg-rose-500/10 flex items-center justify-center">
                        <Repeat size={18} className="text-rose-600" />
                      </div>
                      <span>Most Important Questions</span>
                    </h3>
                    <div className="space-y-4">
                      {result.importantQuestions?.sort((a:any,b:any) => b.score - a.score).map((q: any, i: number) => (
                        <div key={i} className="p-5 bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl hover:border-rose-500/25 hover:bg-rose-500/[0.03] transition-all duration-200 group/item">
                          <div className="flex justify-between items-start gap-4 mb-3">
                            <p className="text-[#111827] font-medium leading-relaxed group-hover/item:text-[#111827] transition-colors">{q.questionText}</p>
                            <span className="shrink-0 bg-rose-500/15 text-rose-700 px-3 py-1 rounded-full text-xs font-bold border border-rose-500/20 whitespace-nowrap shadow-sm">
                              Score: {q.score}/100
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-xs text-rose-600/70 bg-rose-500/[0.04] px-3 py-2 rounded-lg w-fit">
                            <Activity size={14} /> {q.reason}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* High Probability Expected */}
                <div className="relative group rounded-3xl overflow-hidden transition-all duration-300 hover:shadow-sm">
                  <div className="absolute inset-0 bg-[#FFFFFF] backdrop-blur-xl" />
                  <div className="absolute inset-0 rounded-3xl border border-[#E5E7EB] group-hover:border-emerald-500/15 transition-colors duration-300" />
                  <div className="absolute top-0 right-0 w-40 h-40 bg-emerald-500/8 blur-[60px] rounded-full pointer-events-none" />
                  <div className="relative z-10 p-8">
                    <h3 className="text-2xl font-bold text-[#111827] mb-6 flex items-center gap-2.5 border-b border-[#E5E7EB] pb-4">
                      <div className="w-9 h-9 rounded-lg bg-emerald-500/10 flex items-center justify-center shadow-sm">
                        <Target size={18} className="text-emerald-700" />
                      </div>
                      <span>Predicted for Next Exam</span>
                    </h3>
                    <div className="space-y-4">
                      {result.predictedQuestions?.sort((a:any,b:any) => b.score - a.score).map((q: any, i: number) => (
                        <div key={i} className="flex gap-4 p-5 bg-emerald-500/[0.04] border border-emerald-500/15 rounded-2xl hover:bg-emerald-500/[0.07] hover:border-emerald-400/25 transition-all duration-200 items-start">
                          <div className="w-8 h-8 rounded-full bg-emerald-500/15 flex items-center justify-center text-emerald-700 shrink-0 mt-0.5 shadow-sm border border-emerald-500/20">
                            <span className="text-sm font-bold">{i+1}</span>
                          </div>
                          <div className="flex-1">
                            <div className="flex justify-between items-start gap-4 mb-2">
                              <p className="text-[#111827] font-medium leading-relaxed">{q.questionText}</p>
                              <span className="shrink-0 text-emerald-700 text-xs font-bold bg-emerald-500/10 px-2.5 py-1 rounded-md border border-emerald-500/15 shadow-sm">
                                Score: {q.score}
                              </span>
                            </div>
                            <p className="text-[#1E3A2F]/60 text-xs">{q.reason}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

              </div>

            </div>
          </div>
        )}
      </div>
    </div>
  );
}


export default function PYQPredictorPage() {
  return (
    <PremiumAiGate toolName="PYQ Predictor">
      <PYQPredictorPageInner />
    </PremiumAiGate>
  );
}