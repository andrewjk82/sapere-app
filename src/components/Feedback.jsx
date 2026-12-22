import React, { useState, useEffect, useCallback } from 'react';
import { collection, getDocs, query, orderBy, where, limit, startAfter, deleteDoc, deleteField, doc, updateDoc, Timestamp } from 'firebase/firestore';
import { MessageSquare, ArrowLeft } from 'lucide-react';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { useProfile } from '../context/ProfileContext';
import { useToast } from '../context/ToastContext';
import { localCache } from '../services/localCacheService';
import MathView from './MathView';
import { splitFeedbackImages, imageStripUpdate, mergeFeedbackImages } from '../utils/feedbackImages';
import { saveFeedbackImages, loadFeedbackImages, deleteFeedbackImages } from '../utils/feedbackImageStore';

// Page size for each feedback read.
const PAGE_LIMIT = 50;
// v2: text only (photos live in IndexedDB, see feedbackImages.js).
const cacheKeyFor = (uid) => `feedback:v2:${uid}`;

// Normalise savedAt (live Timestamp, cached {millis}, or gradedAt fallback) to
// a plain millisecond number used for sorting and as the delta-query cursor.
const noteMs = (n) => {
  const s = n?.savedAt;
  if (s && typeof s.toMillis === 'function') return s.toMillis();
  if (s && typeof s.millis === 'number') return s.millis; // cached timestamp shape
  if (n?.gradedAt) { const d = new Date(n.gradedAt); if (!isNaN(d.getTime())) return d.getTime(); }
  return 0;
};

const normalise = (id, data) => ({ id, ...data, savedAtMs: noteMs(data) });
const sortDesc = (arr) => [...arr].sort((a, b) => (b.savedAtMs || 0) - (a.savedAtMs || 0));

/**
 * Student-facing Feedback page: shows every teacher comment as a card.
 * Source: users/{uid}/saved_feedback (written by gradingService when a teacher
 * sends a comment). Opening this page clears the dashboard "unread" badge.
 *
 * Reads are incremental to keep Firestore traffic flat: cached cards render
 * instantly (0 reads), then only cards newer than the cached cursor are
 * fetched — and the fetch is skipped entirely when there is no unread badge
 * and a cache already exists. A first load (no cache) pulls the latest
 * PAGE_LIMIT cards.
 */
const Feedback = ({ setActiveTab }) => {
  const { user } = useAuth();
  const { profile } = useProfile();
  const { showToast } = useToast();
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);

  const unreadCount = Number(profile?.unreadFeedbackCount) || 0;

  const load = useCallback(async () => {
    if (!user?.uid) return;
    const uid = user.uid;
    const key = cacheKeyFor(uid);
    localCache.remove(`feedback:v1:${uid}`); // v1 cached the photos too (could overflow localStorage)
    const cached = localCache.get(key);
    const cachedNotes = Array.isArray(cached?.notes) ? cached.notes : [];
    const withDeviceImages = async (list) => {
      const images = await loadFeedbackImages(uid, list.map((n) => n.id));
      return sortDesc(list.map((n) => mergeFeedbackImages(n, images[n.id])));
    };

    // 1. Render cached cards immediately — no read.
    if (cachedNotes.length) {
      setNotes(await withDeviceImages(cachedNotes));
      setLoading(false);
    }

    // 2. Skip the network entirely when nothing is new and we already have a
    //    cache (the unread badge is the free "is there anything new" signal).
    const pendingStrip = cached?.pendingStrip || {};
    if (cachedNotes.length && unreadCount === 0 && !Object.keys(pendingStrip).length) {
      setLoading(false);
      return;
    }

    setLoading((prev) => (cachedNotes.length ? false : prev));
    try {
      const cursor = cached?.lastSavedAtMs || 0;
      const col = collection(db, 'users', uid, 'saved_feedback');
      // Delta read when we have a cursor. Without one (first open on this device)
      // every card is read once, page by page, so the photos of older cards move too.
      const docs = [];
      if (cursor > 0) {
        docs.push(...(await getDocs(query(col, where('savedAt', '>', Timestamp.fromMillis(cursor)), orderBy('savedAt', 'desc'), limit(PAGE_LIMIT)))).docs);
      } else {
        let last = null;
        for (;;) {
          const page = await getDocs(last
            ? query(col, orderBy('savedAt', 'desc'), startAfter(last), limit(PAGE_LIMIT))
            : query(col, orderBy('savedAt', 'desc'), limit(PAGE_LIMIT)));
          docs.push(...page.docs);
          if (page.size < PAGE_LIMIT) break;
          last = page.docs[page.docs.length - 1];
        }
      }

      // Move each card's photos to this device, then strip them from Firestore.
      // A photo is removed from Firestore only after this device has stored it.
      const inMemory = {};
      const fetched = [];
      for (const d of docs) {
        const data = d.data();
        const { text, images } = splitFeedbackImages(data);
        const strip = imageStripUpdate(data, deleteField);
        if (images) {
          try {
            await saveFeedbackImages(uid, d.id, images);
            if (strip) pendingStrip[d.id] = strip.deviceImageFields;
          } catch {
            inMemory[d.id] = images; // shown this time; stays in Firestore until a device can keep it
          }
        }
        fetched.push(normalise(d.id, { ...text, deviceImageFields: strip && pendingStrip[d.id] ? strip.deviceImageFields : text.deviceImageFields }));
      }
      for (const [id, fields] of Object.entries(pendingStrip)) {
        try {
          await updateDoc(doc(db, 'users', uid, 'saved_feedback', id), {
            ...Object.fromEntries(fields.map((f) => [f, deleteField()])),
            deviceImageFields: fields,
          });
          delete pendingStrip[id];
        } catch (err) {
          if (err?.code === 'not-found') delete pendingStrip[id]; // card deleted meanwhile
        }
      }

      // Merge fetched into cache (dedupe by id). The cache holds text only.
      const byId = new Map(cachedNotes.map(n => [n.id, n]));
      fetched.forEach(n => byId.set(n.id, n));
      const merged = sortDesc(Array.from(byId.values()));
      const lastSavedAtMs = merged.reduce((mx, n) => Math.max(mx, n.savedAtMs || 0), 0);
      localCache.set(key, { notes: merged, lastSavedAtMs, pendingStrip, savedAt: Date.now() });

      const shown = await withDeviceImages(merged);
      setNotes(shown.map((n) => (inMemory[n.id] ? mergeFeedbackImages(n, inMemory[n.id]) : n)));
    } catch { /* non-fatal — cached cards remain on screen */ }
    finally { setLoading(false); }
  }, [user?.uid, unreadCount]);

  useEffect(() => { load(); }, [load]);

  // Clear the unread badge once the student opens the page.
  useEffect(() => {
    if (!user?.uid) return;
    updateDoc(doc(db, 'users', user.uid), { unreadFeedbackCount: 0 }).catch(() => {});
  }, [user?.uid]);

  const handleDelete = async (id) => {
    if (!user?.uid) return;
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'saved_feedback', id));
      deleteFeedbackImages(user.uid, id);
      setNotes(prev => {
        const next = prev.filter(n => n.id !== id);
        // Keep the cache in sync so the deleted card never reappears from cache.
        const key = cacheKeyFor(user.uid);
        const cached = localCache.get(key) || {};
        localCache.set(key, { ...cached, notes: (cached.notes || []).filter(n => n.id !== id), savedAt: Date.now() });
        return next;
      });
      showToast('Feedback removed.', 'success');
    } catch (err) { showToast('Could not delete: ' + (err?.message || err), 'error'); }
  };

  const formatDate = (note) => {
    const ms = note.savedAtMs || noteMs(note);
    if (!ms) return '';
    const raw = new Date(ms);
    if (isNaN(raw.getTime())) return '';
    return raw.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  };

  return (
    <div className="app-page">
      <div className="app-page__header">
        <div className="app-page__title" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {setActiveTab && (
            <button type="button" aria-label="Back to Dashboard" onClick={() => setActiveTab('Dashboard')} style={{ minWidth: 44, minHeight: 44, justifyContent: 'center', background: 'none', border: 'none', cursor: 'pointer', color: '#64748b', display: 'flex', alignItems: 'center' }}>
              <ArrowLeft size={22} />
            </button>
          )}
          <div>
            <h2>Teacher Feedback</h2>
            <p>Comments your teacher sent on your work</p>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: '640px', margin: 0, width: '100%', paddingBottom: '40px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '60px', color: '#94a3b8' }}>
            <div className="app-spinner" style={{ margin: '0 auto 12px' }} />
            <p style={{ margin: 0, fontWeight: 700 }}>Loading...</p>
          </div>
        ) : notes.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 20px', color: '#94a3b8', background: '#f8fafc', borderRadius: '16px', border: '2px dashed #e2e8f0' }}>
            <MessageSquare size={40} style={{ opacity: 0.2, margin: '0 auto 12px', display: 'block' }} />
            <p style={{ margin: 0, fontWeight: 700 }}>No feedback yet</p>
            <p style={{ margin: '6px 0 0', fontSize: '0.85rem' }}>When your teacher comments on your work, it will appear here.</p>
          </div>
        ) : notes.map(note => (
          <div key={note.id} style={{ padding: '18px', borderRadius: '16px', background: note.correct ? '#f0fdf4' : '#fef2f2', border: `1px solid ${note.correct ? '#bbf7d0' : '#fecaca'}` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
              <span style={{ fontSize: '0.7rem', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.05em', color: note.correct ? '#166534' : '#991b1b', flex: 1 }}>
                {note.correct ? '✅ Correct' : '❌ Incorrect'}
                {note.chapterTitle ? ` · ${note.chapterTitle}` : note.topicTitle ? ` · ${note.topicTitle}` : ''}
                {formatDate(note) ? ` · ${formatDate(note)}` : ''}
              </span>
              <button onClick={() => handleDelete(note.id)} style={{ padding: '4px 10px', borderRadius: '8px', border: '1px solid #e2e8f0', background: '#fff', color: '#64748b', fontWeight: 800, fontSize: '0.7rem', cursor: 'pointer' }}>Delete</button>
            </div>
            {/* The question itself — so the student can re-read what was asked,
                not just the teacher's comment. Image-only questions have no text. */}
            {(note.questionText || note.questionImage || (Array.isArray(note.options) && note.options.length > 0)) && (
              <div style={{ marginBottom: '10px', padding: '12px 14px', background: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                <span style={{ fontSize: '0.65rem', fontWeight: 900, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Question</span>
                {note.questionText && (
                  <MathView content={note.questionText} graphData={note.graphData || null} style={{ fontSize: '0.92rem', fontWeight: 700, color: '#1e293b', marginTop: '6px' }} />
                )}
                {note.questionImage && (
                  <img src={note.questionImage} alt="Question diagram" style={{ width: '100%', maxHeight: '220px', objectFit: 'contain', marginTop: '10px', borderRadius: '10px', background: '#fff' }} />
                )}
                {Array.isArray(note.options) && note.options.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '10px' }}>
                    {note.options.map((opt, i) => {
                      const text = typeof opt === 'string' ? opt : (opt?.text || String(opt));
                      const isCorrect = String(note.correctAnswer) === String(i) || String(note.correctAnswer) === String(text);
                      return (
                        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 12px', borderRadius: '100px', background: isCorrect ? '#f0fdf4' : '#fff', boxShadow: isCorrect ? '0 0 0 2px #10b981' : '0 0 0 1px #e2e8f0' }}>
                          <div style={{ width: '24px', height: '24px', borderRadius: '50%', flexShrink: 0, background: isCorrect ? '#10b981' : '#f1f5f9', color: isCorrect ? '#fff' : '#64748b', display: 'grid', placeItems: 'center', fontWeight: 900, fontSize: '0.78rem' }}>
                            {String.fromCharCode(65 + i)}
                          </div>
                          <MathView content={text} style={{ fontWeight: 600, color: '#1e293b', flex: 1 }} />
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* The student's own submission, so the card stands alone. */}
            {(note.answerText || note.answerImage || (Array.isArray(note.answerImages) && note.answerImages.length > 0)) && (
              <div style={{ marginBottom: '10px' }}>
                <span style={{ fontSize: '0.65rem', fontWeight: 900, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Your answer</span>
                {(Array.isArray(note.answerImages) ? note.answerImages : []).filter(u => u && u.length > 100).map((url, i) => (
                  <img key={i} src={url} alt={`Your work page ${i + 1}`} style={{ width: '100%', objectFit: 'contain', marginTop: '6px', borderRadius: '10px', border: '1px solid #e2e8f0', background: '#fff' }} />
                ))}
                {(!note.answerImages || note.answerImages.length === 0) && note.answerImage && note.answerImage.length > 100 && (
                  <img src={note.answerImage} alt="Your work" style={{ width: '100%', objectFit: 'contain', marginTop: '6px', borderRadius: '10px', border: '1px solid #e2e8f0', background: '#fff' }} />
                )}
                {note.answerText && (
                  <MathView content={note.answerText} style={{ fontSize: '0.9rem', fontWeight: 700, color: '#1e293b', marginTop: '6px' }} />
                )}
              </div>
            )}
            {note.imagesMissing && (
              <p style={{ margin: '0 0 10px', fontSize: '0.78rem', color: '#94a3b8', fontStyle: 'italic' }}>
                The photos for this feedback are saved on the device where you first opened it.
              </p>
            )}

            {/* Correct answer + solution guide. */}
            {(note.correctAnswer || note.solution) && (
              <div style={{ marginBottom: '10px', padding: '12px 14px', background: '#f0fdf4', borderRadius: '12px', border: '1px solid #bbf7d0' }}>
                <span style={{ fontSize: '0.65rem', fontWeight: 900, color: '#15803d', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Correct answer</span>
                {note.correctAnswer && (
                  <MathView content={String(note.correctAnswer)} style={{ fontSize: '0.92rem', fontWeight: 700, color: '#166534', marginTop: '6px' }} />
                )}
                {note.solution && (
                  <div style={{ borderTop: '1px solid #bbf7d0', paddingTop: '10px', marginTop: '10px' }}>
                    <span style={{ fontSize: '0.65rem', fontWeight: 800, color: '#15803d' }}>SOLUTION GUIDE</span>
                    <MathView content={note.solution} style={{ fontSize: '0.85rem', color: '#166534', marginTop: '4px' }} />
                  </div>
                )}
              </div>
            )}
            {note.teacherFeedback ? (
              <p style={{ margin: 0, fontSize: '0.92rem', color: note.correct ? '#166534' : '#7f1d1d', lineHeight: 1.6 }}>{note.teacherFeedback}</p>
            ) : (
              <p style={{ margin: 0, fontSize: '0.88rem', color: '#64748b', lineHeight: 1.6, fontStyle: 'italic' }}>
                {note.correct ? 'Your teacher marked this correct.' : 'Your teacher marked this incorrect.'}
              </p>
            )}
            {note.teacherAnnotation && (
              <img src={note.teacherAnnotation} alt="Teacher markup" style={{ marginTop: '12px', width: '100%', borderRadius: '10px', objectFit: 'contain', border: '1px solid #e2e8f0' }} />
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default Feedback;
