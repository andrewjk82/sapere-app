import { useState, useMemo, useEffect, useRef } from 'react';
import GlossaryFormula from './GlossaryFormula';
import { useAuth } from '../context/AuthContext';
import { useProfile } from '../context/ProfileContext';
import { Search } from 'lucide-react';
import { searchConcepts, cleanQuery } from '../utils/conceptSearch';
import { queueMiss, flushMisses } from '../utils/searchMissLog';

// "What is radius?" → glossary answer. Local only, no Firestore reads.
export default function ConceptSearch({ yearLevel = '', autoFocus = false }) {
  const [q, setQ] = useState('');
  const hits = useMemo(() => searchConcepts(q, yearLevel, 4), [q, yearLevel]);
  const typed = q.trim().length >= 2;
  const { user } = useAuth();
  const { profile } = useProfile();
  const seen = useRef(new Set());
  const stored = profile?.searchMisses?.length || 0;
  // Misses are only queued on the device here; flushMisses sends at most one write a day.
  useEffect(() => {
    const word = cleanQuery(q);
    if (!typed || hits.length || word.length < 3 || seen.current.has(word)) return undefined;
    const t = setTimeout(() => { seen.current.add(word); queueMiss(user?.uid, word); }, 1500);
    return () => clearTimeout(t);
  }, [q, typed, hits.length, user?.uid]);
  useEffect(() => {
    const uid = user?.uid;
    const onHide = () => { if (document.visibilityState === 'hidden') flushMisses(uid, stored); };
    document.addEventListener('visibilitychange', onHide);
    return () => { document.removeEventListener('visibilitychange', onHide); flushMisses(uid, stored); };
  }, [user?.uid, stored]);
  return (
    <div style={{ position: 'relative', width: '100%', maxWidth: 420 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#fff', border: '2px solid #e2e8f0', borderRadius: 999, padding: '3px 12px' }}>
        <Search size={14} color="#64748b" aria-hidden="true" />
        <input
          autoFocus={autoFocus}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Ask a maths word…"
          aria-label="Search maths words"
          style={{ flex: 1, border: 0, outline: 0, boxShadow: 'none', borderRadius: 0, padding: '2px 0', margin: 0, height: 'auto', background: 'transparent', fontSize: '0.85rem', minWidth: 0 }}
        />
      </div>
      {typed && (
        <div style={{ marginTop: 8, padding: 4, maxHeight: 320, overflowY: 'auto' }}>
          {hits.length === 0 ? (
            <div style={{ color: '#64748b', fontSize: '0.9rem' }}>No match yet. Try a single word like “radius” or “fraction”.</div>
          ) : hits.map((h) => (
            <div key={`${h.level}|${h.term}`} style={{ padding: '8px 4px', borderBottom: '1px solid #f1f5f9' }}>
              <div style={{ fontWeight: 800, color: '#0f172a' }}>{h.term} <span style={{ fontWeight: 600, fontSize: '0.7rem', color: '#94a3b8' }}>{h.level}</span></div>
              <div style={{ color: '#334155', fontSize: '0.9rem' }}>{h.def}</div>
              {h.example && <div style={{ color: '#475569', fontSize: '0.85rem', marginTop: 2 }}>e.g. {h.example}</div>}
              <GlossaryFormula tex={h.formula} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
