export interface VaultSubject {
  code: string;
  name: string;
  regulation: string;
  fileName: string;
  repeatedCount: number;
  totalQuestions: number;
}

export const REPEATED_VAULT_SUBJECTS: VaultSubject[] = [
  { code: "BCH507", name: "STRATEGIC FINANCIAL MANAGEMENT", regulation: "R2026", fileName: "BCH507_strategic-financial-management_2026.pdf", repeatedCount: 13, totalQuestions: 13 },
  { code: "21LEH104T", name: "GERMAN", regulation: "R2026", fileName: "21LEH104T_german_2026.pdf", repeatedCount: 13, totalQuestions: 13 },
  { code: "21LEH105T", name: "JAPANESE", regulation: "R2026", fileName: "21LEH105T_japanese_2026.pdf", repeatedCount: 14, totalQuestions: 14 },
  { code: "21MAB101T", name: "CALCULUS AND LINEAR ALGEBRA", regulation: "R2026", fileName: "21MAB101T_calculus-and-linear-algebra_2026.pdf", repeatedCount: 4, totalQuestions: 25 },
  { code: "21CYB101J", name: "CHEMISTRY", regulation: "R2026", fileName: "21CYB101J_chemistry_2026.pdf", repeatedCount: 4, totalQuestions: 25 },
  { code: "21BTB102T", name: "INTRODUCTION TO COMPUTATIONAL BIOLOGY", regulation: "R2026", fileName: "21BTB102T_introduction-to-computational-biology_2026.pdf", repeatedCount: 1, totalQuestions: 25 },
  { code: "21CSS101J", name: "PROGRAMMING FOR PROBLEM SOLVING", regulation: "R2026", fileName: "21CSS101J_programming-for-problem-solving_2026.pdf", repeatedCount: 2, totalQuestions: 25 },
  { code: "21GNH101J", name: "PHILOSOPHY OF ENGINEERING", regulation: "R2026", fileName: "21GNH101J_philosophy-of-engineering_2026.pdf", repeatedCount: 0, totalQuestions: 6 },
  { code: "21LEH101T", name: "COMMUNICATIVE ENGLISH", regulation: "R2026", fileName: "21LEH101T_communicative-english_2026.pdf", repeatedCount: 0, totalQuestions: 25 },
  { code: "21MAB102T", name: "ADVANCED CALCULUS AND COMPLEX ANALYSIS", regulation: "R2026", fileName: "21MAB102T_advanced-calculus-and-complex-analysis_2026.pdf", repeatedCount: 0, totalQuestions: 25 },
  { code: "21PYB102J", name: "SEMICONDUCTOR PHYSICS AND COMPUTATIONAL METHODS", regulation: "R2026", fileName: "21PYB102J_semiconductor-physics-and-computational-methods_2026.pdf", repeatedCount: 15, totalQuestions: 16 },
  { code: "21EES101T", name: "ELECTRICAL AND ELECTRONICS ENGINEERING", regulation: "R2026", fileName: "21EES101T_electrical-and-electronics-engineering_2026.pdf", repeatedCount: 11, totalQuestions: 11 },
  { code: "21CSC101T", name: "OBJECT ORIENTED DESIGN AND PROGRAMMING", regulation: "R2026", fileName: "21CSC101T_object-oriented-design-and-programming_2026.pdf", repeatedCount: 7, totalQuestions: 7 },
  { code: "21MAB201T", name: "TRANSFORMS AND BOUNDARY VALUE PROBLEMS", regulation: "R2026", fileName: "21MAB201T_transforms-and-boundary-value-problems_2026.pdf", repeatedCount: 0, totalQuestions: 10 },
  { code: "21CSC201J", name: "DATA STRUCTURES AND ALGORITHMS", regulation: "R2026", fileName: "21CSC201J_data-structures-and-algorithms_2026.pdf", repeatedCount: 0, totalQuestions: 2 },
  { code: "21CSC202J", name: "OPERATING SYSTEMS", regulation: "R2026", fileName: "21CSC202J_operating-systems_2026.pdf", repeatedCount: 0, totalQuestions: 25 },
  { code: "21CSS201T", name: "COMPUTER ORGANIZATION AND ARCHITECTURE", regulation: "R2026", fileName: "21CSS201T_computer-organization-and-architecture_2026.pdf", repeatedCount: 21, totalQuestions: 25 },
  { code: "21MAB204T", name: "PROBABILITY AND QUEUEING THEORY", regulation: "R2026", fileName: "21MAB204T_probability-and-queueing-theory_2026.pdf", repeatedCount: 0, totalQuestions: 25 },
  { code: "21CSC204J", name: "DESIGN AND ANALYSIS OF ALGORITHMS", regulation: "R2026", fileName: "21CSC204J_design-and-analysis-of-algorithms_2026.pdf", repeatedCount: 0, totalQuestions: 25 },
  { code: "21CSC205P", name: "DATABASE MANAGEMENT SYSTEMS", regulation: "R2026", fileName: "21CSC205P_database-management-systems_2026.pdf", repeatedCount: 12, totalQuestions: 12 },
  { code: "21CSC206T", name: "ARTIFICIAL INTELLIGENCE", regulation: "R2026", fileName: "21CSC206T_artificial-intelligence_2026.pdf", repeatedCount: 0, totalQuestions: 25 },
  { code: "21CSE251T", name: "DIGITAL IMAGE PROCESSING", regulation: "R2026", fileName: "21CSE251T_digital-image-processing_2026.pdf", repeatedCount: 0, totalQuestions: 25 },
  { code: "21PDH209T", name: "SOCIAL ENGINEERING", regulation: "R2026", fileName: "21PDH209T_social-engineering_2026.pdf", repeatedCount: 9, totalQuestions: 10 },
  { code: "21MAB302T", name: "DISCRETE MATHEMATICS", regulation: "R2026", fileName: "21MAB302T_discrete-mathematics_2026.pdf", repeatedCount: 0, totalQuestions: 25 },
  { code: "21CSC301T", name: "FORMAL LANGUAGE AND AUTOMATA", regulation: "R2026", fileName: "21CSC301T_formal-language-and-automata_2026.pdf", repeatedCount: 0, totalQuestions: 25 },
  { code: "21CSC302J", name: "COMPUTER NETWORKS", regulation: "R2026", fileName: "21CSC302J_computer-networks_2026.pdf", repeatedCount: 11, totalQuestions: 11 },
  { code: "21CSC305P", name: "MACHINE LEARNING", regulation: "R2026", fileName: "21CSC305P_machine-learning_2026.pdf", repeatedCount: 0, totalQuestions: 2 },
  { code: "21CSE354T", name: "FULL STACK WEB DEVELOPMENT", regulation: "R2026", fileName: "21CSE354T_full-stack-web-development_2026.pdf", repeatedCount: 0, totalQuestions: 25 },
  { code: "21CSC304J", name: "COMPILER DESIGN", regulation: "R2026", fileName: "21CSC304J_compiler-design_2026.pdf", repeatedCount: 13, totalQuestions: 13 },
  { code: "21CSS303T", name: "DATA SCIENCE", regulation: "R2026", fileName: "21CSS303T_data-science_2026.pdf", repeatedCount: 1, totalQuestions: 25 },
  { code: "21CSE356T", name: "NATURAL LANGUAGE PROCESSING", regulation: "R2026", fileName: "21CSE356T_natural-language-processing_2026.pdf", repeatedCount: 25, totalQuestions: 25 },
  { code: "21CSE362T", name: "CLOUD COMPUTING", regulation: "R2026", fileName: "21CSE362T_cloud-computing_2026.pdf", repeatedCount: 0, totalQuestions: 25 },
  { code: "21MEO104T", name: "TQM AND RELIABILITY ENGINEERING", regulation: "R2026", fileName: "21MEO104T_tqm-and-reliability-engineering_2026.pdf", repeatedCount: 0, totalQuestions: 25 },
  { code: "21ECC201T", name: "PCB DESIGN", regulation: "R2026", fileName: "21ECC201T_pcb_2026.pdf", repeatedCount: 1, totalQuestions: 25 },
  { code: "21ECC202J", name: "ANALOG AND LINEAR ELECTRONIC CIRCUITS", regulation: "R2026", fileName: "21ECC202J_analog-and-linear-electronic-circuits_2026.pdf", repeatedCount: 0, totalQuestions: 25 },
  { code: "21ECC301T", name: "SIGNAL PROCESSING", regulation: "R2026", fileName: "21ECC301T_signal-processing_2026.pdf", repeatedCount: 11, totalQuestions: 11 },
];
