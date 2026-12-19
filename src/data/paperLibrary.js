// The teacher's worksheet / paper library (file names from the Synology Drive folder, 2026-12-19). Names only: the
// files stay on the NAS. Solution files are left out (never handed to students). Add a name here when a paper is added.
// Three files whose names were cut off in the screenshot ("Y9_Expression__equations_and_inequalities_for…") are not listed yet.
export const PAPER_LIBRARY = [
  'Y0_Finance_4', 'Y7_Ch6_ProblemSolving_20', 'Y7_Ch9_Hard25_Verbatim', 'Y8_Ch1_Hard35_Verbatim',
  'Y9 Algebra 1', 'Y9 Financial maths', 'Y9 Indices & Surds', 'Y9 Indices and surd',
  'Y9_Algebra 2', 'Y9_Algebra 3',
  'Y9_Ch1_Common_Mistakes_25', 'Y9_Ch1_Hard25_New', 'Y9_Ch1_Hard25_Verbatim', 'Y9_Ch1_ProblemSolving_20',
  'Y9_Ch2_Common_Mistakes_35', 'Y9_Ch2_Hard35_New', 'Y9_Ch2_Hard35_Verbatim', 'Y9_Ch2_ProblemSolving_35',
  'Y9_Ch7_A', 'Y9_Ch7_B',
  'Y9_Ch11_Common_Mistakes_25', 'Y9_Ch11_Hard25_New', 'Y9_Ch11_Hard25_Verbatim', 'Y9_Ch11_ProblemSolving_20',
  'Y9_Ch12_Probability_Common_Mistakes_35', 'Y9_Ch12_Probability_Hard35_New', 'Y9_Ch12_Probability_ProblemSolving_35', 'Y9_Ch12_Probability_Source35',
  'Y9_Ch13_Common_Mistakes_35', 'Y9_Ch13_Hard35_New', 'Y9_Ch13_Hard35_Verbatim', 'Y9_Ch13_ProblemSolving_35',
  'Y9_Ch14_Common_Mistakes_35', 'Y9_Ch14_Hard35_New', 'Y9_Ch14_Hard35_Verbatim', 'Y9_Ch14_ProblemSolving_35',
  'Y9_Ch15_Common_Mistakes_35', 'Y9_Ch15_Hard35_New', 'Y9_Ch15_Hard35_Verbatim', 'Y9_Ch15_ProblemSolving_35',
  'Y9_Ch16_Hard35_New', 'Y9_Ch16_Hard35_Verbatim', 'Y9_Ch16_ProblemSolving_35',
  'Y9_Ch19_Common_Mistakes_35', 'Y9_Ch19_Hard35_New', 'Y9_Ch19_Hard35_Verbatim', 'Y9_Ch19_ProblemSolving_35',
  'Y9_Comprehensive_A', 'Y9_Comprehensive_B',
  'Y9_Congruence and Special Quadrilaterals_1', 'Y9_Congruence and Special Quadrilaterals_2', 'Y9_Congruence and Special Quadrilaterals_3',
  'Y9_Expression__equations_and_inequalities 1',
  'Y9_Factorisation_1', 'Y9_Factorisation_2', 'Y9_Factorisation_3',
  'Y9_Finance_1', 'Y9_Finance_2', 'Y9_Finance_3', 'Y9_Geometry_1', 'Y9_Geometry_2',
  'Y9_Hard_questions_I', 'Y9_Hard_questions_II', 'Y9_Hard_questions_III', 'Y9_Indices',
  'Y9_Linear equations and inequalities_1', 'Y9_Linear equations and inequalities_2', 'Y9_Linear equations and inequalities_3',
  'Y9_Mid_review_1', 'Y9_Mid_review_2', 'Y9_Mid_review_3', 'Y9_Mid_review_4',
  'Y9_Probability_Test_1', 'Y9_Pymble_test_ready',
  'Y9_Pythagoras_Surds1', 'Y9_Pythagoras_Surds2', 'Y9_Pythagoras_Surds3',
  'Y9_Trigonometry_1', 'Y9_Year 9 Formulas_1', 'Y9_Year 9 Formulas_2', 'Y9_Year 9 Formulas_3',
];

/** Same paper whatever the spacing, case, ".pdf" or underscores. */
export const paperKey = (name) => String(name || '').toLowerCase().replace(/\.(pdf|docx?)$/, '').replace(/[^a-z0-9]+/g, '');

/** 'Y9_Ch1_...' / 'Y10 Algebra' -> '9' / '10'; anything else (or Y0) -> '0' (other). */
export const paperYear = (name) => { const m = /^Y(\d{1,2})(?=[_\s])/i.exec(String(name || '')); return m && Number(m[1]) ? String(Number(m[1])) : '0'; };
