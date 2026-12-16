import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from './AuthContext';
import { recoverMissingXP } from '../services/xpRecoveryService';
import { tryAwardSecretNoteClearBonus } from '../services/secretNoteBonusService';
import { flushExtraRounds } from '../services/extraRoundService';
import { getOfflineUser, stopOffline } from '../utils/offlineAccess';
import { applyTheme } from '../utils/themeStyle';

/**
 * Single shared realtime listener for the signed-in user's own
 * users/{uid} document.
 *
 * Previously Sidebar, Dashboard and Settings each opened their own
 * onSnapshot on the exact same doc — three listeners reading identical
 * data, so every profile change was billed 3×. This provider consolidates
 * them into one; consumers read `profile` for free via useProfile().
 */
const ProfileContext = createContext({ profile: null, profileLoading: true, profileMissing: false });

export const ProfileProvider = ({ children }) => {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);
  // True only once the SERVER has said users/{uid} does not exist. A null `profile`
  // alone also means "first snapshot hasn't arrived", "listener errored" or "offline
  // cache miss" — App used to treat all of those as "new user" and sent already-
  // registered students to the Create account wizard (2026-10 Riel and 24 others).
  const [profileMissing, setProfileMissing] = useState(false);
  const recoveryRanRef = useRef(false);

  // The theme saved on the account follows the student to every device (this device's copy paints first, no flash).
  const accountTheme = profile?.theme;
  useEffect(() => { if (accountTheme) applyTheme(accountTheme); }, [accountTheme]);

  // Run XP recovery once per session after sign-in.
  // Probes last 7 days by direct doc ID — no collection scans.
  useEffect(() => {
    if (!user?.uid || recoveryRanRef.current) return;
    recoveryRanRef.current = true;
    recoverMissingXP(user.uid).catch(() => {});
  }, [user?.uid]);

  // Extra rounds still on this device: send them when the app opens (it may have been closed from the result screen)
  // and whenever it goes to the background. Nothing waiting means no network at all.
  const profileRef = useRef(null);
  useEffect(() => { profileRef.current = profile; }, [profile]);
  const hasProfile = Boolean(profile);
  useEffect(() => {
    if (!user?.uid || !hasProfile || profileRef.current?.role === 'admin') return undefined;
    const flush = () => flushExtraRounds({ uid: user.uid, profile: profileRef.current });
    flush();
    const onVisibility = () => { if (document.visibilityState === 'hidden') flush(); };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', flush);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', flush);
    };
  }, [user?.uid, hasProfile]);

  // Offline mode (teacher's setting): keep the sets on this device filled. Waits until the app has settled, and again
  // after a change that matters. The code is only loaded for students who have it, or had it, on this device.
  const offlineKey = profile && profile.role !== 'admin' ? JSON.stringify([
    profile.offlineMode || null, profile.dailyQuestionCount, profile.dailyPracticeConfig, profile.assignedYear, profile.assignedCourse,
  ]) : '';
  const userId = user?.uid;
  const hasAccountProfile = Boolean(profile);
  useEffect(() => {
    // Someone else has signed in on this device.
    if (userId && hasAccountProfile && getOfflineUser() && getOfflineUser() !== userId) stopOffline();
  }, [userId, hasAccountProfile]);
  useEffect(() => {
    if (!user?.uid || !offlineKey || !profileRef.current?.offlineMode) return undefined;
    const uid = user.uid;
    const timer = window.setTimeout(() => {
      import('../services/offlineSetsService').then((m) => m.refreshOfflineSets(uid, profileRef.current)).catch(() => {});
    }, 15000);
    return () => window.clearTimeout(timer);
  }, [user?.uid, offlineKey]);

  // Answers given on the offline page are sent soon after the app opens, also when offline mode has been turned off since.
  const hasOfflineMode = Boolean(profile?.offlineMode) && profile?.role !== 'admin';
  useEffect(() => {
    if (!userId || !hasOfflineMode) return undefined;
    const timer = window.setTimeout(() => {
      import('../services/offlineSetsService').then((m) => m.sendOfflineSets(userId)).catch(() => {});
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [userId, hasOfflineMode]);

  // Secret-Note clear bonus: local note counts + users.secretNoteClearBonus stamp.
  // Ineligible / already-claimed paths do zero network. Award = 1 txn max/day.
  useEffect(() => {
    if (!user?.uid || !profile || profile.role === 'admin') return undefined;
    tryAwardSecretNoteClearBonus(user.uid, profile).catch(() => {});
    return undefined;
  }, [user?.uid, profile]);

  useEffect(() => {
    if (!user?.uid) {
      setProfile(null);
      setProfileMissing(false);
      setProfileLoading(false);
      recoveryRanRef.current = false;
      return undefined;
    }
    // A different user than the last render: drop the previous user's null/profile in
    // the same pass so nothing downstream reads it as this user's answer.
    setProfile(null);
    setProfileMissing(false);
    setProfileLoading(true);
    const ref = doc(db, 'users', user.uid);
    let unsub = () => {};
    let cancelled = false;
    // Never leave the shell spinning forever if the first snapshot is delayed.
    const safety = window.setTimeout(() => {
      if (!cancelled) setProfileLoading(false);
    }, 8000);

    // Keep realtime profile while visible; pause when tab hidden so overnight
    // background tabs do not re-bill every XP/field write.
    let hasAttachedOnce = false;
    const attach = () => {
      unsub();
      unsub = () => {};
      if (cancelled) return;
      // Always attach at least once (even if tab starts hidden) so login can
      // finish. After the first attach, pause while hidden to save reads.
      if (document.visibilityState === 'hidden' && hasAttachedOnce) return;
      hasAttachedOnce = true;
      unsub = onSnapshot(
        ref,
        (snap) => {
          setProfile(snap.exists() ? snap.data() : null);
          setProfileMissing(!snap.exists() && !snap.metadata.fromCache);
          setProfileLoading(false);
        },
        (err) => {
          console.warn('Profile listener error:', err?.code || err);
          setProfileLoading(false);
        },
      );
    };

    attach();
    const onVis = () => {
      if (document.visibilityState === 'hidden') {
        // Keep first snapshot result; only drop the live listener after attach.
        if (hasAttachedOnce) {
          unsub();
          unsub = () => {};
        }
      } else {
        attach();
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      cancelled = true;
      window.clearTimeout(safety);
      document.removeEventListener('visibilitychange', onVis);
      unsub();
    };
  }, [user?.uid]);

  return (
    <ProfileContext.Provider value={{ profile, profileLoading, profileMissing }}>
      {children}
    </ProfileContext.Provider>
  );
};

export const useProfile = () => useContext(ProfileContext);
