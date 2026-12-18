import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { stopOffline } from '../utils/offlineAccess';
import { forgetDriveToken } from '../services/googleDriveNotes';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithCustomToken
} from 'firebase/auth';
import { auth, googleProvider, ADMIN_EMAIL } from '../firebase/config';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

const toUserState = (firebaseUser) => {
  if (!firebaseUser) return null;
  return {
    uid: firebaseUser.uid,
    email: firebaseUser.email,
    emailVerified: firebaseUser.emailVerified,
    displayName: firebaseUser.displayName,
    photoURL: firebaseUser.photoURL,
    providerData: firebaseUser.providerData || [],
    metadata: firebaseUser.metadata,
  };
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => toUserState(auth.currentUser));
  const [loading, setLoading] = useState(() => !auth.currentUser);
  const [isAdmin, setIsAdmin] = useState(() => auth.currentUser?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase());

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(toUserState(firebaseUser));
      setIsAdmin(firebaseUser?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase());
      setLoading(false);
    });

    // Surfaces errors from the signInWithRedirect fallback (e.g. an account
    // already exists with a different sign-in method) — a redirect that
    // succeeds is already handled by onAuthStateChanged above.
    getRedirectResult(auth).catch((err) => console.error('[auth] Google redirect sign-in failed:', err));

    return unsubscribe;
  }, []);

  const refreshUser = useCallback(async () => {
    const firebaseUser = auth.currentUser;
    if (!firebaseUser) {
      setUser(null);
      setIsAdmin(false);
      return null;
    }

    await firebaseUser.reload();
    await firebaseUser.getIdToken(true);
    const refreshedUser = auth.currentUser;
    setUser(toUserState(refreshedUser));
    setIsAdmin(refreshedUser?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase());
    return refreshedUser;
  }, []);

  useEffect(() => {
    const refreshIfUnverified = () => {
      const firebaseUser = auth.currentUser;
      const isPasswordProvider = firebaseUser?.providerData?.some((p) => p?.providerId === 'password');
      if (firebaseUser && isPasswordProvider && !firebaseUser.emailVerified) {
        refreshUser().catch((err) => console.warn('Email verification refresh failed:', err));
      }
    };

    const handleVisibilityChange = () => {
      if (!document.hidden) refreshIfUnverified();
    };

    window.addEventListener('focus', refreshIfUnverified);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('focus', refreshIfUnverified);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [refreshUser]);

  const signup = async (email, password) => {
    const result = await createUserWithEmailAndPassword(auth, email, password);
    await sendEmailVerification(result.user);
    return result;
  };

  const login = (email, password) => {
    return signInWithEmailAndPassword(auth, email, password);
  };

  // Popups get silently killed by ad/popup blockers, some corporate networks,
  // and in-app browsers — that showed up as a generic "Google login failed"
  // with no way for the student to tell why. Fall back to a full-page
  // redirect for exactly those cases; onAuthStateChanged above picks up the
  // result when the redirect lands back on this page.
  const loginWithGoogle = async () => {
    try {
      return await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const popupUnavailable = [
        'auth/popup-blocked',
        'auth/operation-not-supported-in-this-environment',
        'auth/cancelled-popup-request',
      ].includes(err?.code);
      if (!popupUnavailable) throw err;
      return signInWithRedirect(auth, googleProvider);
    }
  };

  const logout = () => {
    forgetDriveToken();   // a Google Drive token must not outlive the account that connected it
    stopOffline();        // the next person on this device must not see this student's offline sets
    return signOut(auth);
  };

  const resetPassword = (email) => {
    return sendPasswordResetEmail(auth, email);
  };

  const resendVerificationEmail = async () => {
    const firebaseUser = auth.currentUser;
    if (!firebaseUser) throw new Error('No signed-in user.');
    await sendEmailVerification(firebaseUser);
  };

  const value = {
    user,
    isAdmin,
    signup,
    login,
    loginWithGoogle,
    logout,
    resetPassword,
    refreshUser,
    resendVerificationEmail
  };

  // Safety: if onAuthStateChanged is delayed, still mount the app quickly
  // so teachers never sit on a permanent blank white screen after sign-in.
  useEffect(() => {
    if (!loading) return undefined;
    const t = window.setTimeout(() => {
      console.warn('[Auth] auth loading safety timeout');
      setLoading(false);
    }, 2500);
    return () => window.clearTimeout(t);
  }, [loading]);

  return (
    <AuthContext.Provider value={value}>
      {loading ? (
        // Never render an empty document body — that looks like a frozen white page.
        <div
          style={{
            minHeight: '100vh',
            display: 'grid',
            placeItems: 'center',
            background: '#f6f1ff',
          }}
        >
          <div className="app-spinner" aria-label="Loading" />
        </div>
      ) : (
        children
      )}
    </AuthContext.Provider>
  );
};
