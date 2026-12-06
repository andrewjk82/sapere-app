import { useState, useMemo, useEffect, useRef } from 'react';
import { doc, updateDoc, arrayUnion } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { useProfile } from '../context/ProfileContext';
import { Search } from 'lucide-react';
import { searchConcepts, cleanQuery } from '../utils/conceptSearch';

// "What is radius?" → glossary answer. Local only, no Firestore reads.
export default function ConceptSearch({ yearLevel = '' }) {
  const [q, setQ] = useState('');
  const hits = useMemo(() => searchConcepts(q, yearLevel, 4), [q, yearLevel]);
  const typed = q.trim().length >= 2;
  const { user } = useAuth();
  const { profile } = useProfile();
  const sent = useRef(new Set());
  // Misses only: after 1.5s idle, once per word, max 5 per session and 50 stored per student.
  useEffect(() => {
    const word = cleanQuery(q);
    if (!user?.uid || !typed || hits.length || word.length < 3 || sent.current.has(word)) return undefined;
    if (sent.current.size >= 5 || (profile?.searchMisses?.length || 0) >= 50) return undefined;
    const t = setTimeout(() => {
      sent.current.add(word);
      updateDoc(doc(db, 'users', user.uid), { searchMisses: arrayUnion(word.slice(0, 60)) }).catch(() => {});
    }, 1500);
    return () => clearTimeout(t);
  }, [q, typed, hits.length, user?.uid, profile?.searchMisses?.length]);
  return (
    <div style={{ position: 'relative', width: '100%', maxWidth: 420 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#fff', border: '2px solid #e2e8f0', borderRadius: 999, padding: '8px 14px' }}>
        <Search size={16} color="#64748b" aria-hidden="true" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Ask a maths word, e.g. What is radius?"
          aria-label="Search maths words"
          style={{ flex: 1, border: 0, outline: 0, background: 'transparent', fontSize: '0.95rem', minWidth: 0 }}
        />
      </div>
      {typed && (
        <div style={{ position: 'absolute', zIndex: 50, top: 'calc(100% + 6px)', left: 0, right: 0, background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, boxShadow: '0 12px 30px rgba(15,23,42,0.15)', padding: 12, maxHeight: 360, overflowY: 'auto' }}>
          {hits.length === 0 ? (
            <div style={{ color: '#64748b', fontSize: '0.9rem' }}>No match yet. Try a single word like “radius” or “fraction”.</div>
          ) : hits.map((h) => (
            <div key={`${h.level}|${h.term}`} style={{ padding: '8px 4px', borderBottom: '1px solid #f1f5f9' }}>
              <div style={{ fontWeight: 800, color: '#0f172a' }}>{h.term} <span style={{ fontWeight: 600, fontSize: '0.7rem', color: '#94a3b8' }}>{h.level}</span></div>
              <div style={{ color: '#334155', fontSize: '0.9rem' }}>{h.def}</div>
              {h.example && <div style={{ color: '#475569', fontSize: '0.85rem', marginTop: 2 }}>e.g. {h.example}</div>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
