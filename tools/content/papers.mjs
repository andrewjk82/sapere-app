/**
 * Past-paper register: which bank questions belong to which exam paper. READ-ONLY over content/chapters — question
 * ids, content and placement are never touched. publish.mjs writes the result to public/content/ (papers.<hash>.json
 * = the list; papers/<id>.<hash>.json = one paper's question numbers), so the app reads it with no Firestore cost.
 *
 * A new paper appears by itself when its ids look like  <school code><yy>-y<grade>-<task>-…  with a code in AUTO
 * (e.g. khs02-y8-t4-pa-q7). Any other id shape needs one line in PAPERS below. `npm run content:papers` prints the
 * register and the exam-like id prefixes it does not know.
 */
export const AUTO = {
  khs: 'Killara High School',
  nsbhs: 'North Sydney Boys High School',
  wghs: 'Willoughby Girls High School',
  brig: 'Brigidine College',
  sgs: 'Sydney Grammar School',
};
const TASK = { yr: 'Yearly', y: 'Yearly' };
const taskTitle = (code, t) => {
  if (TASK[t]) return TASK[t];
  const m = t.match(/^([ta])(\d)([ab]?)$/);
  if (!m) return null;
  // Killara's "t4" with no letter is the Term 4 exam; everyone else numbers assessment tasks.
  return `${code === 'khs' && m[1] === 't' && m[2] === '4' && !m[3] ? 'Term' : m[1] === 'a' ? 'Assessment' : 'Task'} ${m[2]}${m[3].toUpperCase()}`;
};

const A = 'Advanced'; const E1 = 'Extension 1'; const E2 = 'Extension 2';
// [id prefix(es), school, exam year, school year, exam, course?]
export const PAPERS = [
  // Year 12
  ['abb2020', 'Abbotsleigh', 2020, 12, 'Trial', A],
  ['abbotsleigh2022-e1', 'Abbotsleigh', 2022, 12, 'Trial', E1],
  ['abbotsleigh2020-ext1', 'Abbotsleigh', 2020, 12, 'Trial', E1],
  ['bbhs2022-ext2', 'Blacktown Boys High School', 2022, 12, 'Trial', E2],
  ['barker2021-ext2', 'Barker College', 2021, 12, 'Trial', E2],
  ['caringbah2021-ext2', 'Caringbah High School', 2021, 12, 'Trial', E2],
  ['cranbrook2021-ext2', 'Cranbrook School', 2021, 12, 'Trial', E2],
  ['bhhs2022-ext2', 'Baulkham Hills High School', 2022, 12, 'Trial', E2],
  ['ascham2021-ext2', 'Ascham School', 2021, 12, 'Trial', E2],
  ['abbotsleigh2023-ext2', 'Abbotsleigh', 2023, 12, 'Trial', E2],
  ['cgs2024-ext2', 'Cheltenham Girls High School', 2024, 12, 'Trial', E2],
  ['fortst2021-ext2', 'Fort Street High School', 2021, 12, 'Trial', E2],
  ['girraween2021-ext2', 'Girraween High School', 2021, 12, 'Trial', E2],
  ['gosford2022-ext2', 'Gosford High School', 2022, 12, 'Trial', E2],
  ['hornsby2022-ext2', 'Hornsby Girls High School', 2022, 12, 'Trial', E2],
  ['huntershill2023-ext2', 'Hunters Hill High School', 2023, 12, 'Trial', E2],
  ['hurlstone2021-ext2', 'Hurlstone Agricultural High School', 2021, 12, 'Trial', E2],
  ['jamesruse2022-ext2', 'James Ruse Agricultural High School', 2022, 12, 'Trial', E2],
  ['killara2021-ext2', 'Killara High School', 2021, 12, 'Trial', E2],
  ['kinross2023-ext2', 'Kinross Wolaroi School', 2023, 12, 'Trial', E2],
  ['knox2022-ext2', 'Knox Grammar School', 2022, 12, 'Trial', E2],
  ['manly2021-ext2', 'Manly Selective Campus', 2021, 12, 'Trial', E2],
  ['normanhurstboys2021-ext2', 'Normanhurst Boys High School', 2021, 12, 'Trial', E2],
  ['northsydneyboys2021-ext2', 'North Sydney Boys High School', 2021, 12, 'Trial', E2],
  ['abbotsleigh2021-ext2', 'Abbotsleigh', 2021, 12, 'Trial', E2],
  ['abbotsleigh2021-adv', 'Abbotsleigh', 2021, 12, 'Trial', A],
  ['abbotsleigh2023-adv', 'Abbotsleigh', 2023, 12, 'Trial', A],
  ['amity2022-adv', 'Amity', 2022, 12, 'Trial', A],
  ['ascham2023-adv', 'Ascham', 2023, 12, 'Trial', A],
  ['barker2022-adv', 'Barker', 2022, 12, 'Trial', A],
  ['baulkhamhills2023-adv', 'Baulkham Hills', 2023, 12, 'Trial', A],
  ['blacktownboys2023-adv', 'Blacktown Boys', 2023, 12, 'Trial', A],
  ['caringbah2022-adv', 'Caringbah High School', 2022, 12, 'Trial', A],
  ['cherrybrooktech2022-adv', 'Cherrybrook Technology High School', 2022, 12, 'Trial', A],
  ['danebank2022-adv', 'Danebank', 2022, 12, 'Trial', A],
  ['fortst2022-adv', 'Fort St', 2022, 12, 'Trial', A],
  ['girraween2022-adv', 'Girraween', 2022, 12, 'Trial', A],
  ['glenwood2022-adv', 'Glenwood', 2022, 12, 'Trial', A],
  ['gosford2023-adv', 'Gosford', 2023, 12, 'Trial', A],
  ['hornsby2022-adv', 'Hornsby Girls High School', 2022, 12, 'Trial', A],
  ['huntershill2023-adv', 'Hunters Hill High School', 2023, 12, 'Trial', A],
  ['hurlstone2022-adv', 'Hurlstone Agricultural High School', 2022, 12, 'Trial', A],
  ['abbotsleigh2025-ext2', 'Abbotsleigh', 2025, 12, 'Trial', E2],
  ['amity2020-ma', 'Amity College', 2020, 12, 'Trial', A],
  ['amity2021-ma', 'Amity College', 2021, 12, 'Trial', A],
  ['ascham2020-adv', 'Ascham School', 2020, 12, 'Trial', A],
  ['ascham2022-adv', 'Ascham School', 2022, 12, 'Trial', A],
  ['ascham2020e1', 'Ascham School', 2020, 12, 'Trial', E1],
  ['ascham2020-ext2', 'Ascham School', 2020, 12, 'Trial', E2],
  ['bar2020', 'Barker College', 2020, 12, 'Trial', A],
  ['barker2025-ext2', 'Barker College', 2025, 12, 'Trial', E2],
  ['baulko2020', 'Baulkham Hills High School', 2020, 12, 'Trial', A],
  ['bhhs2020e1', 'Baulkham Hills High School', 2020, 12, 'Trial', E1],
  ['bhhs2020-ext2', 'Baulkham Hills High School', 2020, 12, 'Trial', E2],
  ['bbhs2020', 'Blacktown Boys High School', 2020, 12, 'Trial', A],
  ['bbhs2020e1', 'Blacktown Boys High School', 2020, 12, 'Trial', E1],
  ['bbhs2020-ext2', 'Blacktown Boys High School', 2020, 12, 'Trial', E2],
  ['car2020', 'Caringbah High School', 2020, 12, 'Trial', A],
  ['chs2020e1', 'Caringbah High School', 2020, 12, 'Trial', E1],
  ['caringbah2020-ext2', 'Caringbah High School', 2020, 12, 'Trial', E2],
  ['cgs2020e1', 'Cheltenham Girls High School', 2020, 12, 'Trial', E1],
  ['ch13ext2', 'Cheltenham Girls High School', 2023, 12, 'Trial', E2],
  ['cra2023', 'Cranbrook School', 2023, 12, 'Trial', A],
  ['cranbrook2020e1', 'Cranbrook School', 2020, 12, 'Task 4', E1],
  ['cranbrook2020e2', 'Cranbrook School', 2020, 12, 'Trial', E2],
  ['cths2020', 'Cherrybrook Technology High School', 2020, 12, 'Trial', A],
  ['dane2020', 'Danebank School', 2020, 12, 'Trial', A],
  ['danebank2021-y12e1', 'Danebank School', 2021, 12, 'Trial', E1],
  ['fortst2020', 'Fort Street High School', 2020, 12, 'Trial', A],
  ['fortst2020-e1', 'Fort Street High School', 2020, 12, 'Trial', E1],
  ['fortst2020-y12e2', 'Fort Street High School', 2020, 12, 'Trial', E2],
  ['frensham2021-y12e1', 'Frensham School', 2021, 12, 'Trial', E1],
  ['girr2020', 'Girraween High School', 2020, 12, 'Trial', A],
  ['girraween2020-e1', 'Girraween High School', 2020, 12, 'Trial', E1],
  ['girr2020-y12e2', 'Girraween High School', 2020, 12, 'Trial', E2],
  ['glenwood2020', 'Glenwood High School', 2020, 12, 'Trial', A],
  ['glenwood2020-e1', 'Glenwood High School', 2020, 12, 'Trial', E1],
  ['glenwood2023-y12e2', 'Glenwood High School', 2023, 12, 'Trial', E2],
  ['gosford2020', 'Gosford High School', 2020, 12, 'Trial', A],
  ['gosford2020-e1', 'Gosford High School', 2020, 12, 'Trial', E1],
  ['gosford2020-e2', 'Gosford High School', 2020, 12, 'Trial', E2],
  ['hillsgrammar-25-2u', 'Hills Grammar', 2025, 12, 'Trial', A],
  ['hillsgrammar-25-3u', 'Hills Grammar', 2025, 12, 'Trial', E1],
  ['hillsgrammar-25-4u', 'Hills Grammar', 2025, 12, 'Trial', E2],
  ['hg2020', 'Hornsby Girls High School', 2020, 12, 'Trial', A],
  ['hornsby2020-e1', 'Hornsby Girls High School', 2020, 12, 'Trial', E1],
  ['hornsby2021e2', 'Hornsby Girls High School', 2021, 12, 'Trial', E2],
  ['hh2020', 'Hunters Hill High School', 2020, 12, 'Trial', A],
  ['hunters2020-e1', 'Hunters Hill High School', 2020, 12, 'Trial', E1],
  ['hunters2020-e2', 'Hunters Hill High School', 2020, 12, 'Trial', E2],
  ['hurlstone2020', 'Hurlstone Agricultural High School', 2020, 12, 'Trial', A],
  ['hurlstone2020-e1', 'Hurlstone Agricultural High School', 2020, 12, 'Trial', E1],
  ['hurlstone2020-e2', 'Hurlstone Agricultural High School', 2020, 12, 'Trial', E2],
  ['jamesruse2020-y12a', 'James Ruse Agricultural High School', 2020, 12, 'Trial', A],
  ['jamesruse2020-e1', 'James Ruse Agricultural High School', 2020, 12, 'Trial', E1],
  ['jamesruse2020-e2', 'James Ruse Agricultural High School', 2020, 12, 'Trial', E2],
  ['killara2020-y12a', 'Killara High School', 2020, 12, 'Trial', A],
  ['killara2020-e1', 'Killara High School', 2020, 12, 'Trial', E1],
  ['killara2021-e1', 'Killara High School', 2021, 12, 'Trial', E1],
  ['killara2020-e2', 'Killara High School', 2020, 12, 'Trial', E2],
  ['killara2026-adv', 'Killara High School', 2026, 12, 'Task 1', A],
  ['kings2022-y12a', "The King's School", 2022, 12, 'Trial', A],
  ['kings2021-e1', "The King's School", 2021, 12, 'Trial', E1],
  ['kinross2023-e1', 'Kinross Wolaroi School', 2023, 12, 'Trial', E1],
  ['kinross2022-e2', 'Kinross Wolaroi School', 2022, 12, 'Trial', E2],
  ['knox2022-adv', 'Knox Grammar School', 2022, 12, 'Trial', A],
  ['knox2021-y12a', 'Knox Grammar School', 2021, 12, 'Trial', A],
  ['knox2021-e1', 'Knox Grammar School', 2021, 12, 'Trial', E1],
  ['knox2022-e1', 'Knox Grammar School', 2022, 12, 'Trial', E1],
  ['manly2021-e1', 'Manly Selective Campus', 2021, 12, 'Trial', E1],
  ['merewether2021-e1', 'Merewether High School', 2021, 12, 'Trial', E1],
  ['moriah2022-e1', 'Moriah College', 2022, 12, 'Trial', E1],
  ['newcastlegrammar2021-e1', 'Newcastle Grammar School', 2021, 12, 'Trial', E1],
  ['newington2024-e1', 'Newington College', 2024, 12, 'Trial', E1],
  ['normanhurstboys2021-e1', 'Normanhurst Boys High School', 2021, 12, 'Trial', E1],
  ['northsydneyboys2021-e1', 'North Sydney Boys High School', 2021, 12, 'Task 3', E1],
  ['northsydneygirls2022-e1', 'North Sydney Girls High School', 2022, 12, 'Trial', E1],
  ['penrith2022-e1', 'Penrith Selective High School', 2022, 12, 'Trial', E1],
  ['riverview2021-e1', 'Saint Ignatius College Riverview', 2021, 12, 'Task 4', E1],
  ['stgeorgegirls2021-e1', 'St George Girls High School', 2021, 12, 'Trial', E1],
  ['sydneyboys2022-e1', 'Sydney Boys High School', 2022, 12, 'Trial', E1],
  ['sydneygirls2021-e1', 'Sydney Girls High School', 2021, 12, 'Task 4', E1],
  ['sgs2021-e1', 'Sydney Grammar School', 2021, 12, 'Trial', E1],
  ['sth2021-e1', 'Sydney Technical High School', 2021, 12, 'Trial', E1],
  ['trinity2022-e1', 'Trinity Grammar School', 2022, 12, 'Trial', E1],
  ['knox2021-e2', 'Knox Grammar School', 2021, 12, 'Trial', E2],
  ['loreto2024', 'Loreto Kirribilli', 2024, 12, 'Trial', A],
  ['manly2021-adv', 'NBSC Manly Campus', 2021, 12, 'Trial', A],
  ['manly2020', 'NBSC Manly Campus', 2020, 12, 'Trial', A],
  ['manly2020-e2', 'NBSC Manly Campus', 2020, 12, 'Trial', E2],
  ['manly2020-e1', 'NBSC Manly Campus', 2020, 12, 'Trial', E1],
  ['manly2027-a1', 'NBSC Manly Campus', 2027, 12, 'Assessment 1', A],
  ['merewether2020-e1', 'Merewether High School', 2020, 12, 'Trial', E1],
  ['merewether2025', 'Merewether High School', 2025, 12, 'Trial', A],
  ['merewether2025-e2', 'Merewether High School', 2025, 12, 'Trial', E2],
  ['moriah2021', 'Moriah College', 2021, 12, 'Trial', A],
  ['moriah2021-e1', 'Moriah College', 2021, 12, 'Trial', E1],
  ['moriah2023-adv', 'Moriah College', 2023, 12, 'Trial', A],
  ['moriah2023-e2', 'Moriah College', 2023, 12, 'Trial', E2],
  ['newcastlegrammar2020-e1', 'Newcastle Grammar School', 2020, 12, 'Trial', E1],
  ['newington2024-adv', 'Newington College', 2024, 12, 'Trial', A],
  ['newington2025-e2', 'Newington College', 2025, 12, 'Trial', E2],
  ['normanhurst2021-adv', 'Normanhurst Boys High School', 2021, 12, 'Trial', A],
  ['normanhurst2020-adv', 'Normanhurst Boys High School', 2020, 12, 'Trial', A],
  ['normanhurst2020-e2', 'Normanhurst Boys High School', 2020, 12, 'Trial', E2],
  ['northsydneyboys2021-adv', 'North Sydney Boys High School', 2021, 12, 'Trial', A],
  ['northsydneyboys2020-e1', 'North Sydney Boys High School', 2020, 12, 'Task 3', E1],
  ['northsydneyboys2020-adv', 'North Sydney Boys High School', 2020, 12, 'Task 3', A],
  ['northsydneyboys2020-e2', 'North Sydney Boys High School', 2020, 12, 'Task 3', E2],
  ['riverview2025-ext2', 'Saint Ignatius College Riverview', 2025, 12, 'Trial', E2],
  ['pymble2024-ext2', 'Pymble Ladies College', 2024, 12, 'Trial', E2],
  ['penrith2023-ext2', 'Penrith Selective High School', 2023, 12, 'Trial', E2],
  ['northsydneygirls2022-ext2', 'North Sydney Girls High School', 2022, 12, 'Trial', E2],
  ['northsydneygirls2020-e1', 'North Sydney Girls High School', 2020, 12, 'Trial', E1],
  ['penrith2020-e1', 'Penrith Selective High School', 2020, 12, 'Trial', E1],
  ['trinity2022-adv', 'Trinity Grammar School', 2022, 12, 'Trial', A],
  ['sth2021-ext2', 'Sydney Technical High School', 2021, 12, 'Trial', E2],
  ['sth2021-adv', 'Sydney Technical High School', 2021, 12, 'Trial', A],
  ['sgs2021-adv', 'Sydney Grammar School', 2021, 12, 'Trial', A],
  ['sydneyboys2022-adv', 'Sydney Boys High School', 2022, 12, 'Trial', A],
  ['stgeorgegirls2021-adv', 'St George Girls High School', 2021, 12, 'Trial', A],
  ['sydneygirls2021-adv', 'Sydney Girls High School', 2021, 12, 'Task 4', A],
  ['shore2024-adv', 'Shore', 2024, 12, 'Trial', A],
  ['roseville2023-adv', 'Roseville College', 2023, 12, 'Trial', A],
  ['riverview2022-adv', 'Saint Ignatius College Riverview', 2022, 12, 'Trial', A],
  ['pymble2023-adv', 'Pymble Ladies College', 2023, 12, 'Trial', A],
  ['pymble2023-e1', "Pymble Ladies' College", 2023, 12, 'Trial', E1],
  ['riverview2020-e1', 'Saint Ignatius College Riverview', 2020, 12, 'Trial', E1],
  ['northsydneygirls2020-adv', 'North Sydney Girls High School', 2020, 12, 'Trial', A],
  ['northsydneygirls2020-e2', 'North Sydney Girls High School', 2020, 12, 'Trial', E2],
  ['sydneygirls2020-ext2', 'Sydney Girls High School', 2020, 12, 'Trial', E2],
  ['sydneygirls2020-adv', 'Sydney Girls High School', 2020, 12, 'Trial', A],
  ['sgs2020-ext2', 'Sydney Grammar School', 2020, 12, 'Trial', E2],
  ['sgs2020-adv', 'Sydney Grammar School', 2020, 12, 'Trial', A],
  ['sth2020-ext2', 'Sydney Technical High School', 2020, 12, 'Trial', E2],
  ['sth2020-adv', 'Sydney Technical High School', 2020, 12, 'Trial', A],
  ['trinity2025-ext2', 'Trinity Grammar School', 2025, 12, 'Trial', E2],
  ['tgs2020-adv', 'Trinity Grammar School', 2020, 12, 'Trial', A],
  ['newington2021-e1', 'Newington College', 2021, 12, 'Trial', E1],
  ['normanhurst2020-e1', 'Normanhurst Boys High School', 2020, 12, 'Trial', E1],
  ['penrith2020-adv', 'Penrith Selective High School', 2020, 12, 'Trial', A],
  ['northsydneygirls2022-adv', 'North Sydney Girls High School', 2022, 12, 'Trial', A],
  ['penrith2022-adv', 'Penrith Selective High School', 2022, 12, 'Trial', A],
  ['penrith2022-e2', 'Penrith Selective High School', 2022, 12, 'Trial', E2],
  ['plc2021-adv', "Presbyterian Ladies' College Sydney", 2021, 12, 'Trial', A],
  ['pymble2022-adv', "Pymble Ladies' College", 2022, 12, 'Trial', A],
  ['pymble2022-ext2', "Pymble Ladies' College", 2022, 12, 'Trial', E2],
  ['ravenswood2021-adv', 'Ravenswood School', 2021, 12, 'Trial', A],
  ['riverview2021-adv', 'Saint Ignatius College Riverview', 2021, 12, 'Task 4', A],
  ['riverview2024-ext2', 'Saint Ignatius College Riverview', 2024, 12, 'Trial', E2],
  ['roseville2022-adv', 'Roseville College', 2022, 12, 'Trial', A],
  ['roseville2025-e1', 'Roseville College', 2025, 12, 'Trial', E1],
  ['scots2021-ext2', 'The Scots College', 2021, 12, 'Trial', E2],
  ['scots2021-e1', 'The Scots College', 2021, 12, 'Trial', E1],
  ['shore2023-ext2', 'Shore School', 2023, 12, 'Trial', E2],
  ['shore2022-ext2', 'Shore School', 2022, 12, 'Trial', E2],
  ['shore2022-e1', 'Shore School', 2022, 12, 'Trial', E1],
  ['shore2023-adv', 'Shore School', 2023, 12, 'Trial', A],
  ['sgs2021-ext2', 'Sydney Grammar School', 2021, 12, 'Trial', E2],
  ['sydneygirls2021-ext2', 'Sydney Girls High School', 2021, 12, 'Task 4', E2],
  ['sydneyboys2022-ext2', 'Sydney Boys High School', 2022, 12, 'Trial', E2],
  ['stgeorgegirls2021-ext2', 'St George Girls High School', 2021, 12, 'Trial', E2],
  ['smithshill2022-ext2', 'Smiths Hill High School', 2022, 12, 'Trial', E2],
  ['smithshill2021-ext2', 'Smiths Hill High School', 2021, 12, 'Trial', E2],
  ['smithshill2025-e1', 'Smiths Hill High School', 2025, 12, 'Trial', E1],
  ['stgeorgegirls2020-ext2', 'St George Girls High School', 2020, 12, 'Trial', E2],
  ['stgeorgegirls2020-adv', 'St George Girls High School', 2020, 12, 'Trial', A],
  ['stgeorgegirls2020-e1', 'St George Girls High School', 2020, 12, 'Trial', E1],
  ['sydneyboys2020-e1', 'Sydney Boys High School', 2020, 12, 'Trial', E1],
  ['sydneygirls2020-e1', 'Sydney Girls High School', 2020, 12, 'Trial', E1],
  ['sgs2020-e1', 'Sydney Grammar School', 2020, 12, 'Trial', E1],
  ['sth2020-e1', 'Sydney Technical High School', 2020, 12, 'Trial', E1],
  ['trinity2020-e1', 'Trinity Grammar School', 2020, 12, 'Trial', E1],
  ['cgs2021-e1', 'Cheltenham Girls High School', 2021, 12, 'Trial', E1],
  ['cths2021-e1', 'Cherrybrook Technology High School', 2021, 12, 'Trial', E1],
  ['cranbrook2022-e1', 'Cranbrook School', 2022, 12, 'Trial', E1],
  ['dane2022-e1', 'Danebank School', 2022, 12, 'Trial', E1],
  ['fortst2021-e1', 'Fort Street High School', 2021, 12, 'Task 4', E1],
  ['girraween2021-e1', 'Girraween High School', 2021, 12, 'Trial', E1],
  ['glenwood2021-e1', 'Glenwood High School', 2021, 12, 'Trial', E1],
  ['gosford2022-e1', 'Gosford High School', 2022, 12, 'Trial', E1],
  ['hornsby2022-e1', 'Hornsby Girls High School', 2022, 12, 'Trial', E1],
  ['huntershill2022-e1', 'Hunters Hill High School', 2022, 12, 'Trial', E1],
  ['hurlstone2021-e1', 'Hurlstone Agricultural High School', 2021, 12, 'Task 4', E1],
  ['jamesruse2022-e1', 'James Ruse Agricultural High School', 2022, 12, 'Trial', E1],
  ['sydneyboys2020-ext2', 'Sydney Boys High School', 2020, 12, 'Trial', E2],
  ['sydneyboys2020-adv', 'Sydney Boys High School', 2020, 12, 'Trial', A],
  ['y12adv-task1', 'School not recorded', null, 12, 'Task 1', A],
  // Year 11
  ['abbotsleigh2024-y11a', 'Abbotsleigh', 2024, 11, 'Task 3', A],
  ['barker2021-y11a', 'Barker College', 2021, 11, 'Preliminary', A],
  ['barker2021-adv', 'Barker College', 2021, 12, 'Trial', A],
  ['bhhs2022-adv', 'Baulkham Hills High School', 2022, 12, 'Trial', A],
  ['bbhs2022-adv', 'Blacktown Boys High School', 2022, 12, 'Trial', A],
  ['caringbah2021-adv', 'Caringbah High School', 2021, 12, 'Trial', A],
  ['cths2021-adv', 'Cherrybrook Technology High School', 2021, 12, 'Trial', A],
  ['dane2021-adv', 'Danebank', 2021, 12, 'Trial', A],
  ['fortst2021-adv', 'Fort Street High School', 2021, 12, 'Task 4', A],
  ['girr2021-adv', 'Girraween High School', 2021, 12, 'Trial', A],
  ['glenwood2021-adv', 'Glenwood High School', 2021, 12, 'Trial', A],
  ['gosford2022-adv', 'Gosford High School', 2022, 12, 'Trial', A],
  ['hornsbygirls2021-adv', 'Hornsby Girls High School', 2021, 12, 'Trial', A],
  ['huntershill2022-adv', 'Hunters Hill High School', 2022, 12, 'Trial', A],
  ['jamesruse2022-adv', 'James Ruse Agricultural High School', 2022, 12, 'Trial', A],
  ['killara2021-adv', 'Killara High School', 2021, 12, 'Trial', A],
  ['barker2023-y11e1', 'Barker College', 2023, 11, 'Preliminary', E1],
  ['bh2020-y11e1', 'Baulkham Hills High School', 2020, 11, 'Yearly', E1],
  ['blacktown2020-y11e1', 'Blacktown Boys High School', 2020, 11, 'Yearly', E1],
  ['caringbah2020-y11e1', 'Caringbah High School', 2020, 11, 'Task 3', E1],
  ['fortst2020p', 'Fort Street High School', 2020, 11, 'Task 3', E1],
  ['girraween2020y11', 'Girraween High School', 2020, 11, 'Yearly', E1],
  ['girraween2020-y11a', 'Girraween High School', 2020, 11, 'Yearly', A],
  ['glenwood2020-pre', 'Glenwood High School', 2020, 11, 'Yearly', E1],
  ['gosford2020-pre', 'Gosford High School', 2020, 11, 'Yearly', E1],
  ['hornsby2020-y11a', 'Hornsby Girls High School', 2020, 11, 'Yearly', A],
  ['hornsbygirls2020-e1', 'Hornsby Girls High School', 2020, 11, 'Task 3', E1],
  ['hurlstone2020-y11a', 'Hurlstone Agricultural High School', 2020, 11, 'Task 3', A],
  ['intgrammar2020p', 'International Grammar School', 2020, 11, 'Task 3', A],
  ['kambala2020p', 'Kambala', 2020, 11, 'Yearly', A],
  ['killara2020-y11a', 'Killara High School', 2020, 11, 'Task 3', A],
  ['killara2026', 'Killara High School', 2026, 11, 'Preliminary', A],
  ['knox2020-y11a', 'Knox Grammar School', 2020, 11, 'Yearly', A],
  ['loreto2020-adv', 'Loreto Kirribilli', 2020, 11, 'Task 3', A],
  // Year 10
  ['abb-y10-2025-t4', 'Abbotsleigh', 2025, 10, 'Task 4'],
  ['abbots2023y10', 'Abbotsleigh', 2023, 10, 'Task 4 (Extension)'],
  ['baulko-y10-2020', 'Baulkham Hills High School', 2020, 10, 'Yearly'],
  ['bhhs2010-y10', 'Baulkham Hills High School', 2010, 10, 'Yearly'],
  ['bhhs2011-y10', 'Baulkham Hills High School', 2011, 10, 'Yearly'],
  ['cgs-y10-2024', 'Canberra Grammar School', 2024, 10, 'Yearly'],
  ['ebhs2007-y10', "Epping Boys' High School", 2007, 10, 'Yearly'],
  ['fortst2020-y10-t2', 'Fort Street High School', 2020, 10, 'Task 2'],
  ['fortst2021-y10-t2', 'Fort Street High School', 2021, 10, 'Task 2'],
  ['fortst2023y10', 'Fort Street High School', 2023, 10, 'Task 2'],
  ['girr2019-y10', 'Girraween High School', 2019, 10, 'Yearly'],
  ['girr2020-y10', 'Girraween High School', 2020, 10, 'Yearly'],
  ['hghs2021-y10', 'Hornsby Girls High School', 2021, 10, 'Term 4 Assessment'],
  ['hurlstone2019-y10', 'Hurlstone Agricultural High School', 2019, 10, 'Yearly'],
  ['jr2004-y10', 'James Ruse Agricultural High School', 2004, 10, 'Yearly'],
  ['jr2005-y10', 'James Ruse Agricultural High School', 2005, 10, 'Yearly'],
  ['jr2012', 'James Ruse Agricultural High School', 2012, 10, 'Yearly'],
  ['jr2013', 'James Ruse Agricultural High School', 2013, 10, 'Yearly'],
  ['jrhy2008', 'James Ruse Agricultural High School', 2008, 10, 'Half-Yearly'],
  ['killara2023-y10-t4a', 'Killara High School', 2023, 10, 'Task 4A'],
  ['manly2017-y10', 'NBSC Manly Campus', 2017, 10, 'Yearly'],
  ['manly2023-y10', 'NBSC Manly Campus', 2023, 10, 'Assessment Task 3'],
  ['merewether2022-y10', 'Merewether High School', 2022, 10, 'Semester 2 Examination'],
  ['nbcs2019-y10', 'Northern Beaches Christian School', 2019, 10, 'Yearly'],
  ['nbcs2021-y10', 'Northern Beaches Christian School', 2021, 10, 'Yearly'],
  ['nbsc2021y10', 'NBSC Manly Campus', 2021, 10, 'Task 4'],
  ['nsbhs2006-y10', 'North Sydney Boys High School', 2006, 10, 'Yearly'],
  ['nsbhs2020-y10', 'North Sydney Boys High School', 2020, 10, 'Yearly'],
  ['nsghs2002-y10', 'North Sydney Girls High School', 2002, 10, 'Term 4 Examination'],
  ['nsghs2022-y10', 'North Sydney Girls High School', 2022, 10, 'Yearly'],
  ['penrith2024-y10', 'Penrith Selective High School', 2024, 10, 'Task 4'],
  ['pymble2021-y10', "Pymble Ladies' College", 2021, 10, 'Yearly'],
  ['sbh2004-y10', 'Sydney Boys High School', 2004, 10, 'Yearly'],
  ['sbh2019-y10', 'Sydney Boys High School', 2019, 10, 'Half-Yearly'],
  ['scots2016-y10', 'The Scots College', 2016, 10, 'Yearly'],
  ['scots2020-y10', 'The Scots College', 2020, 10, 'Yearly'],
  ['sghs2011', 'Sydney Girls High School', 2011, 10, 'Yearly'],
  ['sgs2015-y10', 'Sydney Grammar School', 2015, 10, 'Yearly'],
  ['sth2013', 'Sydney Technical High School', 2013, 10, 'Yearly'],
  ['wghs2015-y10', 'Willoughby Girls High School', 2015, 10, 'Yearly'],
  // Year 9
  ['bhs-y9-2023-t4a', 'Ballarat High School', 2023, 9, 'Task 4A'],
  ['ch9t3', 'Chatswood High School', 2025, 9, 'Task 3'],
  ['form3hy2022', 'Sydney Grammar School', 2022, 9, 'Half-Yearly'],
  ['sg2022', 'Sydney Grammar School', 2022, 9, 'Yearly'],
  ['killara2022-y9-t4a', 'Killara High School', 2022, 9, 'Task 4A'],
  ['killara2022-y9-4b', 'Killara High School', 2022, 9, 'Task 4B'],
  ['killara2023-y9-t4a', 'Killara High School', 2023, 9, 'Task 4A'],
  ['y9-killara-24-t4', 'Killara High School', 2024, 9, 'Task 4'],
  ['nsbhs16-y9-t4', 'North Sydney Boys High School', 2016, 9, 'Yearly'],
  ['nsbhs2018-y9', 'North Sydney Boys High School', 2018, 9, 'Task 4'],
  ['nsb-y9-2019-t4', 'North Sydney Boys High School', 2019, 9, 'Yearly'],
  ['wghs-y9-2016-t3', 'Willoughby Girls High School', 2016, 9, 'Task 3'],
  ['y9-willoughby-17-y', 'Willoughby Girls High School', 2017, 9, 'Yearly'],
  ['willoughby2019', 'Willoughby Girls High School', 2019, 9, 'Yearly'],
  ['yr9t3-2023', 'School not recorded', 2023, 9, 'Task 3'],
  ['y9-2023-t4b', 'School not recorded', 2023, 9, 'Task 4B'],
  // Year 8
  ['form2an2020', 'Sydney Grammar School', 2020, 8, 'Yearly'],
  ['f2a22-y8', 'Sydney Grammar School', 2022, 8, 'Yearly'],
  ['form2hy2022', 'Sydney Grammar School', 2022, 8, 'Half-Yearly'],
  ['sgs18-y8', 'Sydney Grammar School', 2018, 8, 'Yearly'],
  ['fsh-y8-2020', 'Fort Street High School', 2020, 8, 'Yearly'],
  ['nsghs-y8-t4-p1', 'North Sydney Girls High School', null, 8, 'Term 4 Sample Paper 1'],
  ['nsghs-y8-t4-p2', 'North Sydney Girls High School', null, 8, 'Term 4 Sample Paper 2'],
  ['nsghs-y8-t4-p3', 'North Sydney Girls High School', null, 8, 'Term 4 Sample Paper 3'],
  ['t3-2022-y8', 'School not recorded', 2022, 8, 'Task 3'],
  ['wghs16-y8', 'Willoughby Girls High School', 2016, 8, 'Yearly'],
  ['wghs2018-y8', 'Willoughby Girls High School', 2018, 8, 'Yearly'],
  ['wghs2023-y8', 'Willoughby Girls High School', 2023, 8, 'Task 4'],
  // Year 7
  ['chs2023ass2', 'Chatswood High School', 2023, 7, 'Assessment 2'],
  ['hghs-y7-t4-2021', 'Hornsby Girls High School', 2021, 7, 'Assessment 4'],
  ['hghs-y7-t4-2024', 'Hornsby Girls High School', 2024, 7, 'Term 4 Assessment'],
  ['hghs2026', 'Hornsby Girls High School', 2026, 7, 'Assessment 2'],
  ['hghs-y7-a3-t4-2026', 'Hornsby Girls High School', 2026, 7, 'Assessment 3'],
  ['y7-killara-23', 'Killara High School', 2023, 7, 'Task 4A'],
  ['y7-killara-23-t4b', 'Killara High School', 2023, 7, 'Task 4B'],
  ['manly2022-y7', 'NBSC Manly Campus', 2022, 7, 'Assessment 1'],
  ['sgi-y7-2013-t3', 'Sydney Grammar School', 2013, 7, 'Task 3'],
  ['sgi-y7-2017', 'Sydney Grammar School', 2017, 7, 'Yearly'],
  ['sgs2020-y7', 'Sydney Grammar School', 2020, 7, 'Yearly'],
  ['t3-2022-y7', 'Great Lakes Senior College', 2022, 7, 'Task 3'],
  ['wghs-y7-2015-t3', 'Willoughby Girls High School', 2015, 7, 'Task 3'],
  ['y7-t3-2018', 'School not recorded', 2018, 7, 'Task 3'],
];

// Second imports of a paper listed above, and "similar question" sets: not papers of their own.
export const IGNORE = ['asc2020', 'bb2020', 'bbhs2020s', 'abb2020s', 'abb2020e1', 'abb2020e1s', 'car2020s', 'cra2023s', 'cths2020s', 'dane2020s', 'fortst2020s', 'girr2020s', 'y9-willoughby-19', 'wghs-y7-2013-t3', 'smilep1-2022',
  'hghs-y7-t4-2021-y7', 'hghs2026-y7c10', 'hghs2026-y7c12-py', 'hghs2026-y7c15-eq', 'hghs2026-y7c2', 'hghs2026-y7c23', 'hghs2026-y7c5-ang', 'hghs2026-y7c9-wm'];

const table = [
  ...PAPERS.flatMap(([p, school, year, grade, exam, course]) => [].concat(p).map((prefix) => ({ prefix, paper: { id: [].concat(p)[0], school, year, grade, exam, ...(course ? { course } : {}) } }))),
  ...IGNORE.map((prefix) => ({ prefix, paper: null })),
].sort((a, b) => b.prefix.length - a.prefix.length);
// Only digits/sections may follow a prefix: "bbhs2020" must not swallow "bbhs2020e1-…".
const startsAt = (id, prefix) => id.startsWith(prefix) && id[prefix.length] === '-';
const AUTO_RE = /^([a-z]+)(\d{2})-y(\d{1,2})-([a-z0-9]+)(?=-)/;

/** { paper, rest } for a question id, or null when it is not part of a known paper. */
export const paperOf = (id) => {
  const hit = table.find((t) => startsAt(id, t.prefix));
  if (hit) return hit.paper ? { paper: hit.paper, rest: id.slice(hit.prefix.length + 1) } : null;
  const m = id.match(AUTO_RE);
  const exam = m && AUTO[m[1]] ? taskTitle(m[1], m[4]) : null;
  if (!exam) return null;
  return { paper: { id: m[0], school: AUTO[m[1]], year: (Number(m[2]) >= 80 ? 1900 : 2000) + Number(m[2]), grade: Number(m[3]), exam }, rest: id.slice(m[0].length + 1) };
};

/** "pa-q12iii" → { section: 'pa', label: '12iii' };  "mc3" → { section: '', label: '3' };  "s2-p4q1a" → s2-p4 / 1a */
export const splitLabel = (rest) => {
  let m = rest.match(/^mc(\d+[a-z]*)$/);
  if (m) return { section: '', label: m[1] };
  m = rest.match(/^([a-z])(\d+)-([ivx]+)$/); // d2-iii → section d, 2iii
  if (m) return { section: m[1], label: m[2] + m[3] };
  m = rest.match(/^(?:(.*?)-?)?q0*(\d.*|[a-z]+)$/);
  if (m) return { section: (m[1] || '').replace(/-$/, ''), label: m[2].replace(/[-_]/g, '') };
  m = rest.match(/^(?:(.*)-)?0*(\d+[a-z0-9-]*)$/) || rest.match(/^([a-z]+\d?)-(.+)$/) || rest.match(/^([a-z]+)0*(\d.*)$/);
  return m ? { section: m[1] || '', label: String(m[2]).replace(/[-_]/g, '') } : { section: '', label: rest };
};

const isSimilar = (q) => /adapted from|similar/i.test(String(q.meta?.source || ''));
const natural = (a, b) => a.localeCompare(b, undefined, { numeric: true });

/**
 * entries: [{ q, topicId, topicTitle }] (active questions) → papers sorted by school year, then school and exam year.
 * Each has qs = [[questionId, label, section, topicId], …] in printed order.
 */
export const buildPapers = (entries) => {
  const byPaper = new Map();
  const ids = new Set(entries.map((e) => e.q.id));
  for (const { q, topicId } of entries) {
    const hit = paperOf(q.id);
    if (!hit) continue;
    // Variants made from a real question: "…q12v", "…q2-var", "…mc1s". A roman (iv) / (v) part is a real question.
    const base = q.id.replace(/v$/, '');
    const romanIv = /iv$/.test(q.id) && ids.has(`${base}ii`);
    if (isSimilar(q) || /-var\d*$/.test(q.id) || /mc\d+[a-z]*s$/.test(q.id) || (/v$/.test(q.id) && ids.has(base) && !romanIv)) continue;
    if (!byPaper.has(hit.paper.id)) byPaper.set(hit.paper.id, { ...hit.paper, rows: new Map() });
    const { section, label } = splitLabel(hit.rest);
    const rows = byPaper.get(hit.paper.id).rows;
    const key = `${section}|${label}`;
    if (!rows.has(key)) rows.set(key, [q.id, label, section, topicId]);
  }
  const out = [...byPaper.values()].map(({ rows, ...p }) => {
    const list = [...rows.values()];
    // A whole question imported next to its own parts (14 + 14a, 14b) would be marked twice: keep the parts.
    const qs = list.filter(([, label, section]) => !(/^\d+$/.test(label) && list.some(([, l, s]) => s === section && (l === `${label}a` || l === `${label}i` || l === `${label}ai`))));
    qs.sort((a, b) => natural(a[2], b[2]) || natural(a[1], b[1]));
    return { ...p, title: [p.school, p.year, p.exam].filter(Boolean).join(' '), count: qs.length, qs };
  });
  out.sort((a, b) => a.grade - b.grade || natural(a.school, b.school) || (b.year || 0) - (a.year || 0) || natural(a.title, b.title));
  return { papers: out };
};

const ROMAN = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x'];
// Some imports number sub-parts 11c1, 11c2 where the paper prints (c)(i), (c)(ii).
const printed = (label) => label.replace(/^(\d+[a-z])(\d+)$/, (all, a, n) => (ROMAN[n - 1] ? a + ROMAN[n - 1] : all));
const isPartOf = (whole, part) => part !== whole && part.startsWith(whole) && !/\d/.test(part[whole.length]);

/**
 * Marks exactly as printed on the paper (tools/content/paper-marks.json: { paperId: { '11ai': 2, … } }), put on the questions as a
 * fifth value, plus `total`. A part the bank does not have becomes a row with the id '~<label>' so the total stays the
 * paper's own. When a bank question cannot be given its printed marks the paper is returned unchanged with the reason.
 */
export const applyMarks = (paper, table) => {
  if (!table) return { paper };
  const used = new Set();
  const qs = [];
  // Papers whose numbers restart in each section name the section too: 'pa:12iii'.
  const seen = paper.qs.map((r) => printed(r[1]));
  const repeats = new Set(seen).size !== seen.length;
  const find = (label, section) => {
    const whole = section ? `${section}:${label}` : label;
    return table[whole] ? [whole] : Object.keys(table).filter((l) => isPartOf(whole, l) && !paper.qs.some((r) => r[2] === section && (section ? `${section}:` : '') + printed(r[1]) === l));
  };
  for (const row of paper.qs) {
    const label = printed(row[1]);
    let parts = find(label, row[2]);
    if (!parts.length && row[2] && !repeats) parts = table[label] ? [label] : Object.keys(table).filter((l) => isPartOf(label, l) && !seen.includes(l));
    if (!parts.length || parts.some((l) => used.has(l))) return { paper, problem: `${paper.id}: no printed marks for ${row[2] ? `${row[2]}:` : ''}${row[1]}` };
    parts.forEach((l) => used.add(l));
    qs.push([...row.slice(0, 4), parts.reduce((n, l) => n + table[l], 0)]);
  }
  for (const [key, marks] of Object.entries(table)) {
    if (used.has(key)) continue;
    const [label, section = ''] = key.split(':').reverse();
    qs.push([`~${key}`, label, section, '', marks]);
  }
  qs.sort((a, b) => natural(a[2], b[2]) || natural(a[1], b[1]));
  return { paper: { ...paper, qs, total: Object.values(table).reduce((n, m) => n + m, 0) } };
};
