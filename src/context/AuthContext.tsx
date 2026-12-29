import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  User,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  reauthenticateWithPopup,
  signOut
} from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  BOOTSTRAP_OWNER_EMAIL,
  OperationType,
  handleFirestoreError,
  setDriveAccessToken,
  clearDriveAccessToken
} from '../firebase';

export interface UserProfileData {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  activeRole: 'viewer' | 'creator' | 'owner';
}

interface AuthContextType {
  user: User | null;
  profile: UserProfileData | null;
  authReady: boolean;
  userStateReady: boolean;
  isAdmin: boolean;
  isSigningIn: boolean;
  isConnectingDrive: boolean;
  driveAccessToken: string | null;
  isDriveConnected: boolean;
  authError: string;
  isAuthModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  signInWithGoogle: () => Promise<boolean>;
  connectGoogleDrive: () => Promise<string | null>;
  clearDriveToken: () => void;
  signOutUser: () => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function readLocalNumber(key: string, fallback: number): number {
  const saved = localStorage.getItem(key);
  if (saved === null) return fallback;
  const parsed = parseInt(saved, 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

function readLocalStringArray(key: string, fallback: string[], maxLen: number): string[] {
  try {
    const saved = localStorage.getItem(key);
    if (!saved) return fallback;
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) return fallback;
    return parsed.filter((v): v is string => typeof v === 'string').slice(0, maxLen);
  } catch {
    return fallback;
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfileData | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [userStateReady, setUserStateReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [isConnectingDrive, setIsConnectingDrive] = useState(false);
  const [driveAccessToken, setDriveTokenState] = useState<string | null>(null);
  const [authError, setAuthError] = useState('');
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  const updateDriveToken = (token: string | null) => {
    setDriveAccessToken(token);
    setDriveTokenState(token);
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async currentUser => {
      setUser(currentUser);
      setUserStateReady(false);

      if (!currentUser) {
        updateDriveToken(null);
        setProfile(null);
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }

      // Determine admin status
      let adminStatus =
        currentUser.emailVerified &&
        currentUser.email?.toLowerCase() === BOOTSTRAP_OWNER_EMAIL.toLowerCase();

      if (!adminStatus && currentUser.emailVerified) {
        const adminPath = `admins/${currentUser.uid}`;
        try {
          const adminSnap = await getDoc(doc(db, 'admins', currentUser.uid));
          if (adminSnap.exists()) {
            adminStatus = true;
          }
        } catch {
          // Regular users may not have an admin entry
          void adminPath;
        }
      }
      setIsAdmin(adminStatus);

      // Ensure /users/{uid} exists
      const userPath = `users/${currentUser.uid}`;
      try {
        const userRef = doc(db, 'users', currentUser.uid);
        const userSnap = await getDoc(userRef);

        if (userSnap.exists()) {
          const data = userSnap.data() as Partial<UserProfileData>;
          setProfile({
            uid: currentUser.uid,
            displayName: (data.displayName || currentUser.displayName || 'Pengguna Dramaku').slice(0, 100),
            email: data.email || currentUser.email || '',
            photoURL: data.photoURL || currentUser.photoURL || '',
            activeRole: data.activeRole || (adminStatus ? 'owner' : 'viewer')
          });
        } else if (currentUser.email && currentUser.emailVerified) {
          const newProfile: UserProfileData = {
            uid: currentUser.uid,
            displayName: (currentUser.displayName || currentUser.email.split('@')[0] || 'Pengguna Dramaku').slice(0, 100),
            email: currentUser.email.slice(0, 254),
            photoURL: currentUser.photoURL && /^https?:\/\//.test(currentUser.photoURL)
              ? currentUser.photoURL.slice(0, 500)
              : '',
            activeRole: adminStatus ? 'owner' : 'viewer'
          };
          await setDoc(userRef, {
            ...newProfile,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
          });
          setProfile(newProfile);
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, userPath);
      }

      // Ensure /userStates/{uid} exists (initializes from local state on first cloud login)
      const statePath = `userStates/${currentUser.uid}`;
      try {
        const stateRef = doc(db, 'userStates', currentUser.uid);
        const stateSnap = await getDoc(stateRef);

        if (!stateSnap.exists() && currentUser.emailVerified) {
          const initialHistory = (() => {
            try {
              const saved = localStorage.getItem('dramaku_history');
              if (!saved) return [];
              const parsed = JSON.parse(saved);
              return Array.isArray(parsed) ? parsed.slice(0, 50) : [];
            } catch {
              return [];
            }
          })();

          await setDoc(stateRef, {
            ownerId: currentUser.uid,
            coins: 0,
            viewerBalanceRp: 0,
            creatorBalanceRp: 0,
            watchlist: [],
            likedDramas: [],
            unlockedEpisodes: readLocalStringArray('dramaku_unlocked', [], 300),
            recentHistory: initialHistory,
            updatedAt: serverTimestamp()
          });
        }
        setUserStateReady(true);
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, statePath);
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsubscribe();
  }, []);

  const signInWithGoogle = async (): Promise<boolean> => {
    setIsSigningIn(true);
    setAuthError('');
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      if (credential?.accessToken) {
        updateDriveToken(credential.accessToken);
      }
      return true;
    } catch (error) {
      const code = (error as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError('Login dibatalkan.');
      } else if (code === 'auth/popup-blocked') {
        setAuthError('Pop-up login diblokir oleh browser. Izinkan pop-up untuk melanjutkan.');
      } else if (code === 'auth/unauthorized-domain') {
        setAuthError('Domain ini belum diizinkan di Firebase Console > Authentication > Authorized domains.');
      } else {
        setAuthError('Gagal masuk dengan akun Google. Silakan coba lagi.');
      }
      return false;
    } finally {
      setIsSigningIn(false);
    }
  };

  const connectGoogleDrive = async (): Promise<string | null> => {
    setIsConnectingDrive(true);
    setAuthError('');
    try {
      const result = auth.currentUser
        ? await reauthenticateWithPopup(auth.currentUser, googleProvider)
        : await signInWithPopup(auth, googleProvider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      const token = credential?.accessToken || null;
      if (token) {
        updateDriveToken(token);
        return token;
      }
      setAuthError('Token akses Google Drive tidak diterima. Silakan coba lagi dan pastikan izin Drive disetujui.');
      return null;
    } catch (error) {
      const code = (error as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError('Koneksi Google Drive dibatalkan.');
      } else if (code === 'auth/popup-blocked') {
        setAuthError('Pop-up Google diblokir oleh browser. Izinkan pop-up untuk menghubungkan Google Drive.');
      } else if (code === 'auth/user-mismatch') {
        setAuthError('Akun Google yang dipilih berbeda dengan akun yang sedang login.');
      } else if (code === 'auth/unauthorized-domain') {
        setAuthError('Domain ini belum diizinkan di Firebase Console > Authentication > Authorized domains.');
      } else {
        setAuthError('Gagal menghubungkan Google Drive. Silakan coba lagi.');
      }
      return null;
    } finally {
      setIsConnectingDrive(false);
    }
  };

  const clearDriveToken = () => {
    clearDriveAccessToken();
    setDriveTokenState(null);
  };

  const signOutUser = async () => {
    setAuthError('');
    updateDriveToken(null);
    await signOut(auth);
    setIsAuthModalOpen(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authReady,
        userStateReady,
        isAdmin,
        isSigningIn,
        isConnectingDrive,
        driveAccessToken,
        isDriveConnected: Boolean(driveAccessToken),
        authError,
        isAuthModalOpen,
        openAuthModal: () => setIsAuthModalOpen(true),
        closeAuthModal: () => setIsAuthModalOpen(false),
        signInWithGoogle,
        connectGoogleDrive,
        clearDriveToken,
        signOutUser,
        clearAuthError: () => setAuthError('')
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
};
