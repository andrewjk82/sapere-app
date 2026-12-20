/**
 * practicePoolService.js
 *
 * 학생마다 practice_pool/main 문서 하나를 유지한다.
 *
 * 구조:
 *   users/{uid}/practice_pool/main
 *   {
 *     curriculumSignature: string,   // 할당 변경 감지용
 *     cycle: number,                 // 전체 소진 후 몇 번째 순환
 *     chapter_pools: {
 *       [chapterId]: {
 *         ids:  string[],   // 해당 챕터의 전체 문제 ID
 *         done: string[],   // 이미 출제된 ID
 *         easy: string[],   // 그중 difficulty:'easy' 인 ID (난이도 상한용)
 *       }
 *     },
 *     chapter_accuracy: {
 *       [chapterId]: { correct: number, total: number }
 *     },
 *     updatedAt: serverTimestamp,
 *   }
 *
 * 읽기 비용:
 *   - 출제 1회: practice_pool 1 read + 문제 fetch ~2 reads = 3 reads (고정)
 *   - 커리큘럼 변경 시만: question_index 챕터 수만큼 추가 read (드묾)
 */

import {
  doc,
  getDoc,
  runTransaction,
  FieldPath,
  arrayUnion,
  arrayRemove,
  updateDoc,
  increment,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { readChapterIndex } from './questionIndexService';
import { buildDailyTargets, getCurriculumSignature } from './dailyAssignmentService';
import { allocateQuotas, easyAllowanceFor, pickExtraRoundIds } from '../utils/poolAllocation';
import { withTimeout, retryOnTimeout } from '../utils/withTimeout';

// A read or transaction that gets no answer (weak Wi-Fi) used to hold Daily Practice on "Loading…" until the 45s
// start guard gave up, and every retry waited on the same silence. Reads are asked again after 8s; a transaction
// that has not committed in 20s fails the start so the student can retry (a late commit is harmless — it writes
// the same pool state).
const readPool = (uid) => retryOnTimeout(() => getDoc(poolRef(uid)));
const POOL_TX_TIMEOUT_MS = 20000;

// ─── helpers ────────────────────────────────────────────────────────────────

const poolRef = (uid) => doc(db, 'users', uid, 'practice_pool', 'main');

// Bumped when chapter_pools gains a field daily selection depends on. A pool written
// by an older build is rebuilt on the student's next load (done[] is preserved), which
// is how existing pools pick up `easy`.
const POOL_SCHEMA_VERSION = 2;
const schemaStale = (pool) => Number(pool?.schema || 0) < POOL_SCHEMA_VERSION;

// 세션 내 in-memory 캐시 — 같은 uid/signature 조합은 Firestore를 다시 읽지 않음.
// prepareNextDailyAssignment 등 퀴즈 완료 후 두 번째 호출에서 reads를 막기 위함.
const _poolCache = new Map(); // uid → { signature, data }

const getCached = (uid, signature) => {
  const entry = _poolCache.get(uid);
  return entry?.signature === signature ? entry.data : null;
};
const setCached = (uid, signature, data) => {
  _poolCache.set(uid, { signature, data });
};

const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// 마지막 reconcile 결과 — "전역 membershipVersion이 올랐을 때 이 학생의 챕터가
// 실제로 바뀌었는가". dailyAssignmentService가 과제 재생성 여부를 판단할 때 읽는다.
const _membershipChanged = new Map(); // uid → boolean

/** 챕터별 ID 집합 비교 (순서 무시). */
const sameIdSet = (a = [], b = []) => {
  if (a.length !== b.length) return false;
  const setB = new Set(b.map(String));
  return a.every((id) => setB.has(String(id)));
};

/**
 * 배정 챕터들의 question_index를 읽어온다. (챕터당 1 read)
 * 전역 카운터가 움직였을 때만 호출된다 — 평소 경로에는 영향 없음.
 */
const readTargetIndexes = async (chapterIds) => Promise.all(
  chapterIds.map(async (chapterId) => {
    const index = await readChapterIndex(chapterId);
    return {
      chapterId,
      ids: index?.ids?.map(String) || [],
      easyIds: index?.easyIds?.map(String) || [],
    };
  }),
);

/**
 * 전역 membershipVersion이 올랐을 때, 이 학생의 챕터 구성이 실제로 바뀌었는지.
 * ensurePracticePool이 방금 계산해 둔 값을 그대로 돌려준다 (추가 read 없음).
 */
export const poolMembershipChanged = async (uid, studentProfile, membershipVersion) => {
  await ensurePracticePool(uid, studentProfile, membershipVersion);
  return _membershipChanged.get(uid) === true;
};

// ─── init / refresh pool ────────────────────────────────────────────────────

/**
 * 풀이 없거나 커리큘럼 시그니처가 바뀐 경우에만 재빌드.
 * 이미 최신이면 아무것도 안 함 (추가 read 없음).
 *
 * Returns: pool data object (Firestore 데이터 형태)
 */
export const ensurePracticePool = async (uid, studentProfile, membershipVersion) => {
  if (!uid) throw new Error('uid required');

  // 시그니처는 선생님이 정하는 범위(학년·챕터·dailyPracticeConfig)만 반영한다.
  // 전역 membershipVersion은 일부러 제외 — 그건 "문제은행 어딘가가 바뀌었다"는
  // 뜻일 뿐 "이 학생의 챕터가 바뀌었다"는 뜻이 아닌데, 시그니처에 섞으면 무관한
  // 챕터 한 곳만 편집해도 전원의 풀이 재빌드된다. 대신 아래에서 실제 인덱스와
  // 대조해 확인한다 (2026-07-29: 외부 스크립트가 워딩 몇 개 고치면서 전역
  // membershipVersion을 찍어 전원 재빌드가 걸린 사례).
  const newSignature = getCurriculumSignature(studentProfile);
  const mv = Number(membershipVersion) || 0;

  // 세션 캐시 히트 + 전역 버전도 그대로 → Firestore read 없음
  const cached = getCached(uid, newSignature);
  if (cached && !schemaStale(cached) && Number(cached.membershipVersion || 0) === mv) {
    _membershipChanged.set(uid, false);
    return cached;
  }

  const snap = await readPool(uid);
  const existing = snap.exists() ? snap.data() : null;

  let targets;
  try {
    targets = buildDailyTargets(studentProfile);
  } catch {
    throw new Error('No valid curriculum targets found for this student.');
  }
  const chapterIds = Array.from(targets.targetChapterIds);

  // ✓ GATE 3: Sanity check — all rebuilt chapters must match assigned years.
  // If dailyPracticeConfig changes between rebuild cycles, stale chapters from
  // the old config may linger in practice_pool. Log mismatches for audit.
  const yearNumbers = new Set(
    targets.assignedYears
      .map((y) => {
        const num = parseInt(String(y).replace(/\D/g, ''), 10);
        return Number.isFinite(num) ? num : null;
      })
      .filter((n) => n !== null),
  );
  chapterIds.forEach((cid) => {
    const chYearMatch = String(cid).match(/^y(\d+)/);
    if (chYearMatch) {
      const chYear = parseInt(chYearMatch[1], 10);
      if (!yearNumbers.has(chYear)) {
        console.warn(
          `⚠️ practicePool: Chapter ${cid} (Year ${chYear}) ` +
          `outside assigned years [${Array.from(yearNumbers)}] for uid=${uid}. ` +
          `This chapter will be filtered at question-fetch time.`,
        );
      }
    }
  });

  // A pool from an older schema falls through to the full rebuild below so it picks up
  // chapter_pools[].easy; done[] survives that rebuild, so nothing is re-served.
  if (existing && !schemaStale(existing) && existing.curriculumSignature === newSignature) {
    // 배정 범위는 그대로. 전역 버전까지 같으면 확인할 것도 없다 (read 0).
    if (Number(existing.membershipVersion || 0) === mv) {
      _membershipChanged.set(uid, false);
      setCached(uid, newSignature, existing);
      return existing;
    }

    // 전역 버전만 움직였다 → 이 학생 챕터가 진짜 바뀌었는지 인덱스로 확인.
    // (챕터당 1 read, 전역 bump 직후 세션에서만 발생)
    const observed = await readTargetIndexes(chapterIds);
    const prevPools = existing.chapter_pools || {};
    const unchanged = observed.length === Object.keys(prevPools).length
      && observed.every(({ chapterId, ids }) => sameIdSet(ids, prevPools[chapterId]?.ids || []));

    if (unchanged) {
      // 이 학생과 무관한 편집이었다. chapter_pools/done[]은 손대지 않고
      // 확인한 전역 버전만 기록해 다음 세션에서 재확인하지 않게 한다.
      _membershipChanged.set(uid, false);
      const merged = { ...existing, membershipVersion: mv };
      setCached(uid, newSignature, merged);
      // Not awaited: the stamp only saves the next session a re-check, so the student does not wait a round trip for it.
      runTransaction(db, async (transaction) => {
        const liveSnap = await transaction.get(poolRef(uid));
        if (!liveSnap.exists()) return;
        transaction.set(poolRef(uid), { membershipVersion: mv }, { merge: true });
      }).catch((err) => {
        // 기록 실패는 치명적이지 않다 — 다음 세션에 다시 확인할 뿐이다.
        console.warn('practice pool membership stamp failed (non-critical):', err?.code || err);
      });
      return merged;
    }

    // 실제로 바뀌었다 → 아래 재빌드 경로로 진행 (done[]은 보존된다).
    _membershipChanged.set(uid, true);
    return rebuildPool({ uid, newSignature, mv, indexResults: observed });
  }

  // 배정 범위 자체가 바뀌었거나 풀이 아예 없음 → 전체 재빌드.
  _membershipChanged.set(uid, true);
  const indexResults = await readTargetIndexes(chapterIds);
  return rebuildPool({ uid, newSignature, mv, indexResults });
};

/**
 * chapter_pools를 indexResults 기준으로 다시 만든다. done[]은 아직 존재하는
 * ID에 한해 보존된다.
 */
const rebuildPool = async ({ uid, newSignature, mv, indexResults }) => {

  // 재빌드 자체(read-modify-write)는 반드시 트랜잭션으로 — 위의 getDoc은 stale할
  // 수 있고, 그 스냅샷 기준으로 setDoc(merge:false)를 쓰면 방금 selectDailyQuestions
  // 리셋이나 updatePoolAfterQuiz가 커밋한 done[]을 통째로 덮어써 지워버릴 수 있다.
  // 이 문서를 건드리는 다른 두 경로(selectDailyQuestions, updatePoolAfterQuiz)는
  // 이미 트랜잭션인데 이 리빌드 경로만 평범한 getDoc+setDoc이었던 게 원인 —
  // membershipVersion이 자주 bump되는 환경(시드 편집이 잦음)에서 완료 직후 재빌드가
  // 겹치면 방금 done 처리된 문제가 다시 undone으로 보여 며칠 뒤 재출제됐다
  // (2026-07-25, y9-4/y9-7 등 소진되지 않은 챕터에서 실제 확인).
  const ref = poolRef(uid);
  const newPool = await withTimeout(runTransaction(db, async (transaction) => {
    const liveSnap = await transaction.get(ref);
    const live = liveSnap.exists() ? liveSnap.data() : null;

    // 동시 호출이 이미 같은 시그니처 AND 같은 전역 버전으로 재빌드해 뒀다면 그대로 사용.
    // 시그니처만 비교하면 안 된다 — 배정 범위가 그대로인 채 문제 추가/삭제만
    // 일어난 경우(시그니처 동일, membershipVersion만 상승)에 이 가드가 재빌드를
    // 통째로 건너뛰어 새 문제가 풀에 영영 들어오지 않는다.
    if (live
      && live.curriculumSignature === newSignature
      && Number(live.membershipVersion || 0) === mv) return live;

    const prevPools = live?.chapter_pools || {};
    const prevAccuracy = live?.chapter_accuracy || {};
    const chapter_pools = {};
    indexResults.forEach(({ chapterId, ids, easyIds }) => {
      const prev = prevPools[chapterId] || {};
      const prevDoneSet = new Set(prev.done || []);
      // 여전히 active인 ID만 done으로 유지
      const done = ids.filter((id) => prevDoneSet.has(id));
      chapter_pools[chapterId] = { ids, done, easy: easyIds || [] };
    });

    const next = {
      schema: POOL_SCHEMA_VERSION,
      curriculumSignature: newSignature,
      membershipVersion: mv,
      cycle: live?.cycle || 0,
      chapter_pools,
      chapter_accuracy: prevAccuracy,
      updatedAt: serverTimestamp(),
    };
    transaction.set(ref, next);
    return next;
  }), POOL_TX_TIMEOUT_MS);

  setCached(uid, newSignature, newPool);
  return newPool;
};

// ─── select questions ────────────────────────────────────────────────────────

/**
 * practice_pool 에서 questionCount 개를 선택해 반환.
 *
 * 알고리즘:
 *   1. 챕터별 배분: 챕터 크기의 제곱근에 비례 (작은 챕터가 같은 문제를 너무 자주 반복하지 않게),
 *      정확도 낮은 챕터(약점)에 약간 가중, 소수점은 무작위 반올림 (utils/poolAllocation)
 *   3. undone이 target보다 적은 챕터 → 부족분을 약점 챕터 중 여유있는 곳에서 충당
 *   4. 전체 undone < questionCount → 전체 리셋(cycle+1) 후 재시도
 *
 * Returns: { selectedIds: string[], chapterBreakdown: { [chapterId]: string[] }, poolData }
 */
// undone 계산 — chapter_pools 스냅샷에서 ids - done
const getUndone = (pools) => {
  const result = {};
  Object.entries(pools || {}).forEach(([cid, cp]) => {
    const doneSet = new Set(cp.done || []);
    result[cid] = (cp.ids || []).filter((id) => !doneSet.has(id));
  });
  return result;
};

export const selectDailyQuestions = async (uid, questionCount) => {
  // Use in-memory cache if available — ensurePracticePool already read/wrote
  // the pool doc in this call chain, so a second getDoc is redundant. Only
  // used to find the chapter id list; the reset check below always reads the
  // LIVE document inside a transaction (see comment there).
  const cachedEntry = _poolCache.get(uid);
  let seed = cachedEntry?.data || null;
  if (!seed) {
    const snap = await readPool(uid);
    if (!snap.exists()) throw new Error('Practice pool not initialized. Call ensurePracticePool first.');
    seed = snap.data();
  }
  const chapterIds = Object.keys(seed.chapter_pools || {});
  if (chapterIds.length === 0) throw new Error('No chapters in practice pool.');

  // 챕터별 개별 리셋 + 전체 리셋을 하나의 트랜잭션으로 처리.
  // 반드시 라이브 문서를 읽어서 판단해야 한다 — 캐시/이전 getDoc 스냅샷을
  // 기준으로 setDoc(merge:false)를 쓰면, 방금 updatePoolAfterQuiz가 커밋한
  // done[] 갱신을 통째로 덮어써서 지워버릴 수 있다 (리셋 대상이 아닌 챕터까지
  // 포함해서). 2026-07 Riel 학생 리포트 — 소진되지 않은 챕터(y6-frac, y6-ar)의
  // 개별 문제가 며칠 간격으로 재출제된 사고의 원인 중 하나.
  const ref = poolRef(uid);
  const resolved = await withTimeout(runTransaction(db, async (transaction) => {
    const snap = await transaction.get(ref);
    const live = snap.exists() ? snap.data() : seed;
    let chapter_pools = live.chapter_pools || {};
    let undoneMap = getUndone(chapter_pools);

    // 챕터별 개별 리셋: undone이 0인 챕터는 그 챕터만 done 초기화.
    // 이렇게 해야 Ch7처럼 문제가 많은 챕터에 deficit이 몰리지 않고
    // 각 챕터가 독립적으로 순환한다.
    const perChapterReset = {};
    chapterIds.forEach((cid) => {
      if ((undoneMap[cid] || []).length === 0 && (chapter_pools[cid]?.ids || []).length > 0) {
        perChapterReset[cid] = { ...chapter_pools[cid], done: [] };
      }
    });
    let cycle = live.cycle || 0;
    let changed = false;
    if (Object.keys(perChapterReset).length > 0) {
      chapter_pools = { ...chapter_pools, ...perChapterReset };
      undoneMap = getUndone(chapter_pools);
      changed = true;
    }

    // 전체 소진 (챕터 자체에 문제가 아예 없는 경우 등 극단적 케이스) → 전체 리셋
    const totalUndone = Object.values(undoneMap).reduce((s, arr) => s + arr.length, 0);
    if (totalUndone < questionCount) {
      const resetPools = {};
      chapterIds.forEach((cid) => {
        resetPools[cid] = { ...chapter_pools[cid], done: [] };
      });
      chapter_pools = resetPools;
      cycle += 1;
      changed = true;
    }

    if (!changed) return live;
    const next = { ...live, chapter_pools, cycle, updatedAt: serverTimestamp() };
    transaction.set(ref, next);
    return next;
  }), POOL_TX_TIMEOUT_MS);

  const chapter_pools = resolved.chapter_pools || {};
  const chapter_accuracy = resolved.chapter_accuracy || {};
  if (resolved.curriculumSignature) setCached(uid, resolved.curriculumSignature, resolved);

  const undoneMap = getUndone(chapter_pools);
  const totalUndone = Object.values(undoneMap).reduce((s, arr) => s + arr.length, 0);

  // 실제로 꺼낼 수 있는 수 (풀 자체가 questionCount보다 작은 극단적 경우 대비)
  const actualCount = Math.min(questionCount, totalUndone);

  // 정확도 낮은 순 정렬 (데이터 없으면 0.5로 취급 → 중간)
  const sortedByWeakness = [...chapterIds].sort((a, b) => {
    const aa = chapter_accuracy[a];
    const ab = chapter_accuracy[b];
    const ra = aa && aa.total > 0 ? aa.correct / aa.total : 0.5;
    const rb = ab && ab.total > 0 ? ab.correct / ab.total : 0.5;
    return ra - rb; // 오름차순 = 약점 먼저
  });

  // 챕터별 배분: 챕터 크기의 제곱근에 비례하고 약점 챕터에 약간 가중 (utils/poolAllocation).
  // 예전에는 모든 챕터에 똑같이(하루 1문제씩) 나눠서, 문제가 4개뿐인 챕터는 4일마다 같은 문제가
  // 되풀이되는데 1,900개짜리 챕터는 한 번도 반복되지 않았다 (2026-10 Year 7 Yue Teng 리포트).
  // 문제가 없는 빈 챕터(ids=0)는 가중치 0이라 자동으로 제외된다.
  const sizes = {};
  chapterIds.forEach((cid) => { sizes[cid] = (chapter_pools[cid]?.ids || []).length; });
  const targets = allocateQuotas({ chapterIds, sizes, accuracy: chapter_accuracy, count: actualCount });

  // undone < target인 챕터 → 가능한 만큼만, deficit 계산
  let totalDeficit = 0;
  chapterIds.forEach((cid) => {
    const available = undoneMap[cid].length;
    if (targets[cid] > available) {
      totalDeficit += targets[cid] - available;
      targets[cid] = available;
    }
  });

  // deficit → 약점 챕터 중 여유있는 곳에서 충당
  if (totalDeficit > 0) {
    for (const cid of sortedByWeakness) {
      if (totalDeficit <= 0) break;
      const surplus = undoneMap[cid].length - targets[cid];
      if (surplus > 0) {
        const take = Math.min(surplus, totalDeficit);
        targets[cid] += take;
        totalDeficit -= take;
      }
    }
  }

  // 최종 선택 (챕터 내 셔플, 전체도 셔플)
  // globalSeen으로 교차-챕터 중복을 막고, 중복으로 빠진 만큼 다른 챕터 여분에서 보충.
  const chapterBreakdown = {};
  const allSelected = [];
  const globalSeen = new Set();
  const shuffledUndone = {}; // 챕터별 셔플된 undone 목록 (보충 시 재사용)

  // 난이도 상한: 이미 숙달한 챕터(정확도 > STRONG_ACCURACY)는 하루 easy 몫이
  // 10% 이하로 제한된다. 하루 단위 예산 배분은 utils/poolAllocation 참고.
  const easyAllowance = easyAllowanceFor({ chapterIds, targets, accuracy: chapter_accuracy });

  chapterIds.forEach((cid) => {
    shuffledUndone[cid] = shuffle(undoneMap[cid]);
    const avail = shuffledUndone[cid].filter((id) => !globalSeen.has(id));
    let picked;
    if (easyAllowance[cid] === undefined) {
      picked = avail.slice(0, targets[cid]);
    } else {
      // easy는 할당된 몫까지만 먼저 섞어 넣고, 나머지는 non-easy로 채운다.
      const easySet = new Set(chapter_pools[cid]?.easy || []);
      const easy = avail.filter((id) => easySet.has(id));
      const rest = avail.filter((id) => !easySet.has(id));
      const head = easy.slice(0, easyAllowance[cid]);
      picked = head.concat(rest.slice(0, Math.max(0, targets[cid] - head.length)));
      if (picked.length < targets[cid]) {
        // 이 챕터에 easy 말고 남은 게 없다. 할당량을 비우면 위 트랜잭션의 전체 리셋을
        // 건드리게 되므로, 상한을 넘겨서라도 채우는 쪽이 낫다.
        picked = picked.concat(easy.slice(head.length, head.length + (targets[cid] - picked.length)));
      }
    }
    picked.forEach((id) => globalSeen.add(id));
    chapterBreakdown[cid] = picked;
    allSelected.push(...picked);
  });

  // 중복 제거로 모자란 만큼 → 약점 챕터 순으로 여분에서 보충
  let deficit = actualCount - allSelected.length;
  if (deficit > 0) {
    for (const cid of sortedByWeakness) {
      if (deficit <= 0) break;
      const extras = shuffledUndone[cid].filter((id) => !globalSeen.has(id));
      const take = extras.slice(0, deficit);
      take.forEach((id) => globalSeen.add(id));
      chapterBreakdown[cid] = [...(chapterBreakdown[cid] || []), ...take];
      allSelected.push(...take);
      deficit -= take.length;
    }
  }

  return {
    selectedIds: shuffle(allSelected),
    chapterBreakdown,
    poolData: resolved,
  };
};

/**
 * Extra IDs when the first draw was short after filtering (e.g. isActive:false).
 * Prefers still-undone questions; if not enough, reuses done IDs not in excludeIds
 * so Year 5–6 seed-only assignments can still fill to the requested count.
 *
 * No extra Firestore read when the in-memory pool cache is warm.
 *
 * @returns {string[]}
 */
export const pickExtraPoolIds = async (uid, { excludeIds = [], count = 10 } = {}) => {
  if (!uid || count <= 0) return [];

  const exclude = new Set((excludeIds || []).map(String));
  const cachedEntry = _poolCache.get(uid);
  let data = cachedEntry?.data || null;
  if (!data) {
    const snap = await readPool(uid);
    if (!snap.exists()) return [];
    data = snap.data();
  }

  const chapter_pools = data.chapter_pools || {};
  const undone = [];
  const recycled = [];

  Object.values(chapter_pools).forEach((cp) => {
    const ids = cp?.ids || [];
    const doneSet = new Set((cp?.done || []).map(String));
    ids.forEach((id) => {
      const sid = String(id);
      if (!sid || exclude.has(sid)) return;
      if (doneSet.has(sid)) recycled.push(sid);
      else undone.push(sid);
    });
  });

  const pick = [...shuffle(undone)];
  if (pick.length < count) {
    pick.push(...shuffle(recycled).filter((id) => !pick.includes(id)));
  }
  return pick.slice(0, count);
};

// ─── extra rounds ────────────────────────────────────────────────────────────

// Ids for an extra round: at most one read, once per page load; later rounds reuse the document already in memory.
export const pickExtraRoundPoolIds = async (uid, options) => {
  if (!uid) return [];
  let data = _poolCache.get(uid)?.data || null;
  if (!data) {
    const snap = await readPool(uid);
    if (!snap.exists()) return [];
    data = snap.data();
    setCached(uid, data.curriculumSignature, data);
  }
  return pickExtraRoundIds(data, options);
};

// Adds "these were shown" to a batch without reading the document: one write however many rounds it covers, instead of
// updatePoolAfterQuiz's transaction per round. Keeps the copy in memory up to date when there is one (after a reload
// there is none; the ids came from the pool, and a chapter the pool no longer has is ignored when questions are drawn).
export const queueExtraRoundDone = (batch, uid, results) => {
  const data = _poolCache.get(uid)?.data || null;
  const pools = data?.chapter_pools || null;
  const byChapter = {};
  results.forEach(({ id, chapterId, correct }) => {
    // Generated questions (primary years) are never in the pool, so there is nothing to mark.
    if (!id || !chapterId || String(id).startsWith('gen-') || (pools && !pools[chapterId])) return;
    if (!byChapter[chapterId]) byChapter[chapterId] = { ids: [], correct: 0 };
    byChapter[chapterId].ids.push(String(id));
    if (correct) byChapter[chapterId].correct += 1;
  });
  const fields = [];
  Object.entries(byChapter).forEach(([cid, { ids, correct }]) => {
    fields.push(new FieldPath('chapter_pools', cid, 'done'), arrayUnion(...ids));
    fields.push(new FieldPath('chapter_accuracy', cid, 'correct'), increment(correct));
    fields.push(new FieldPath('chapter_accuracy', cid, 'total'), increment(ids.length));
    if (!data) return;
    pools[cid] = { ...pools[cid], done: [...new Set([...(pools[cid].done || []), ...ids])] };
    const previous = data.chapter_accuracy?.[cid] || { correct: 0, total: 0 };
    data.chapter_accuracy = {
      ...(data.chapter_accuracy || {}),
      [cid]: { correct: previous.correct + correct, total: previous.total + ids.length },
    };
  });
  if (fields.length > 0) batch.update(poolRef(uid), ...fields);
};

// ─── offline sets ────────────────────────────────────────────────────────────

// A question kept on a device for offline mode is marked as shown, so Daily Practice does not give it as well. Accuracy
// is not touched: nothing has been answered. Returns what was marked ({ id, chapterId }), to be handed back if the set
// is thrown away unused; a question that was already marked is not in it, so it stays marked.
export const reservePoolIds = async (uid, questions) => {
  const data = _poolCache.get(uid)?.data;
  const fresh = (questions || []).map((q) => ({ id: String(q.id), chapterId: q.chapterId })).filter(({ id, chapterId }) => {
    const pool = data?.chapter_pools?.[chapterId];
    return pool && (pool.ids || []).map(String).includes(id) && !(pool.done || []).map(String).includes(id);
  });
  await changeDone(uid, fresh, true);
  return fresh;
};
export const releasePoolIds = (uid, reserved) => changeDone(uid, reserved, false);

const changeDone = async (uid, rows, done) => {
  const byChapter = {};
  (rows || []).forEach(({ id, chapterId }) => { (byChapter[chapterId] ||= []).push(String(id)); });
  const chapters = Object.entries(byChapter);
  if (chapters.length === 0) return;
  const change = done ? arrayUnion : arrayRemove;
  await updateDoc(poolRef(uid), ...chapters.flatMap(([cid, ids]) => [new FieldPath('chapter_pools', cid, 'done'), change(...ids)]));
  const pools = _poolCache.get(uid)?.data?.chapter_pools;
  if (!pools) return;
  chapters.forEach(([cid, ids]) => {
    if (!pools[cid]) return;
    const now = new Set((pools[cid].done || []).map(String));
    ids.forEach((id) => (done ? now.add(id) : now.delete(id)));
    pools[cid] = { ...pools[cid], done: [...now] };
  });
};

// ─── update pool after quiz ──────────────────────────────────────────────────

/**
 * 퀴즈 완료 후 호출.
 * - 출제된 문제 → done에 추가
 * - 챕터별 정확도 누적
 *
 * @param {string} uid
 * @param {Array<{id: string, chapterId: string, correct: boolean}>} results
 */
export const updatePoolAfterQuiz = async (uid, results) => {
  if (!uid || !Array.isArray(results) || results.length === 0) return;

  try {
    // 챕터별 그룹핑 (라이브 문서 읽기 전에 미리 계산 — 트랜잭션 콜백은 충돌 시
    // 재시도될 수 있으므로 순수 계산이어야 한다)
    const byChapter = {};
    results.forEach(({ id, chapterId, correct }) => {
      if (!id || !chapterId) return;
      if (!byChapter[chapterId]) byChapter[chapterId] = { ids: [], correct: 0, total: 0 };
      byChapter[chapterId].ids.push(String(id));
      byChapter[chapterId].total += 1;
      if (correct) byChapter[chapterId].correct += 1;
    });
    if (Object.keys(byChapter).length === 0) return;

    // 트랜잭션으로 라이브 문서를 읽고 커밋 — getDoc/setDoc(merge:false) 조합은
    // 같은 문서를 쓰는 selectDailyQuestions의 챕터 리셋과 경합하면 방금 추가한
    // done[]이 통째로 유실될 수 있었다 (finishQuiz에서 이 호출을 await 없이
    // fire-and-forget으로 날리던 것과 겹쳐 실제로 발생 — 2026-07 Riel 학생 리포트).
    const ref = poolRef(uid);
    const updated = await runTransaction(db, async (transaction) => {
      const snap = await transaction.get(ref);
      if (!snap.exists()) return null;
      const data = snap.data();
      const chapter_pools = JSON.parse(JSON.stringify(data.chapter_pools || {}));
      const chapter_accuracy = JSON.parse(JSON.stringify(data.chapter_accuracy || {}));

      Object.entries(byChapter).forEach(([cid, { ids, correct, total }]) => {
        // done 업데이트
        if (chapter_pools[cid]) {
          const doneSet = new Set(chapter_pools[cid].done || []);
          ids.forEach((id) => doneSet.add(id));
          chapter_pools[cid] = { ...chapter_pools[cid], done: [...doneSet] };
        }
        // 정확도 누적
        const prev = chapter_accuracy[cid] || { correct: 0, total: 0 };
        chapter_accuracy[cid] = {
          correct: prev.correct + correct,
          total: prev.total + total,
        };
      });

      const next = { ...data, chapter_pools, chapter_accuracy, updatedAt: serverTimestamp() };
      transaction.set(ref, next);
      return next;
    });

    // Update cache in-place so the next selectDailyQuestions call uses fresh
    // data without an extra Firestore read.
    if (updated?.curriculumSignature) setCached(uid, updated.curriculumSignature, updated);
  } catch (err) {
    // non-critical: 실패해도 퀴즈 경험에 영향 없음
    console.warn('updatePoolAfterQuiz failed (non-critical):', err?.code || err);
  }
};
