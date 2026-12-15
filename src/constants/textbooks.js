// The textbook used for each track. Only books confirmed from the app's own imports are listed.
export const TEXTBOOKS = {
  'Year 7': 'ICE-EM Mathematics 7, 3rd ed.',
  'Year 11|Extension 1': 'CambridgeMATHS Extension 1 Year 11, 2nd ed.',
  'Year 12|Advanced': 'CambridgeMATHS Advanced Year 12, 2nd ed.',
  'Year 12|Extension 1': 'CambridgeMATHS Extension 1 Year 12, 2nd ed.',
  'Year 12|Extension 2': 'CambridgeMATHS Extension 2 Year 12',
};

export const textbookFor = (year, course) => TEXTBOOKS[course ? `${year}|${course}` : year] || '';
