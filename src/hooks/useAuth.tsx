import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  deleteField,
  doc,
  getDoc,
  onSnapshot,
  setDoc,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import type { UserProfile, WorkspaceSummary } from '../types/finance';

export type { UserProfile, WorkspaceSummary };

interface AuthContextType {
  user: FirebaseUser | null;
  profile: UserProfile | null;
  workspaces: WorkspaceSummary[];
  loading: boolean;
  signIn: () => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (data: Partial<UserProfile>) => Promise<void>;
  switchWorkspace: (workspaceId: string) => Promise<void>;
  clearCurrentWorkspace: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [workspaces, setWorkspaces] = useState<WorkspaceSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubProfile: Unsubscribe | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, (firebaseUser) => {
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }

      setUser(firebaseUser);

      if (!firebaseUser) {
        setProfile(null);
        setWorkspaces([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      const userDocRef = doc(db, 'users', firebaseUser.uid);

      unsubProfile = onSnapshot(
        userDocRef,
        (docSnap) => {
          if (docSnap.exists()) {
            setProfile(docSnap.data() as UserProfile);
            setLoading(false);
          } else {
            const initialProfile: UserProfile = {
              uid: firebaseUser.uid,
              email: firebaseUser.email,
              displayName: firebaseUser.displayName,
              photoURL: firebaseUser.photoURL,
              workspaceIds: [],
              balance: 0,
              onboardingCompleted: false,
            };
            setDoc(userDocRef, initialProfile)
              .then(() => {
                setProfile(initialProfile);
                setLoading(false);
              })
              .catch((err) => {
                console.error('Error creating initial user profile:', err);
                setProfile(initialProfile);
                setLoading(false);
              });
          }
        },
        (err) => {
          console.error('Error listening to user profile:', err);
          setLoading(false);
        }
      );
    });

    return () => {
      if (unsubProfile) unsubProfile();
      unsubscribeAuth();
    };
  }, []);

  // Load workspace display names whenever membership changes
  useEffect(() => {
    const ids = profile?.workspaceIds || [];
    if (!user || ids.length === 0) {
      setWorkspaces([]);
      return;
    }

    let cancelled = false;
    Promise.all(
      ids.map(async (id): Promise<WorkspaceSummary | null> => {
        try {
          const snap = await getDoc(doc(db, 'couples', id));
          if (!snap.exists()) return null;
          const data = snap.data();
          if (data.partner1 !== user.uid && data.partner2 !== user.uid) return null;
          return {
            id,
            name: data.name || (data.type === 'Business' ? 'Gestão do Negócio' : 'Finanças Pessoais'),
            type: data.type === 'Business' ? 'Business' : 'Personal',
            role: data.partner1 === user.uid ? 'partner1' : 'partner2',
          };
        } catch {
          return null;
        }
      })
    ).then((results) => {
      if (!cancelled) {
        setWorkspaces(results.filter((item): item is WorkspaceSummary => item !== null));
      }
    });

    return () => {
      cancelled = true;
    };
  }, [user, profile?.workspaceIds, profile?.currentCoupleId]);

  const signIn = useCallback(async () => {
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
  }, []);

  const updateProfile = useCallback(
    async (data: Partial<UserProfile>) => {
      if (!user) return;
      const userDocRef = doc(db, 'users', user.uid);

      const currentWorkspaceIds = profile?.workspaceIds || [];
      const updatedWorkspaceIds = [...currentWorkspaceIds];

      if (data.currentCoupleId && !updatedWorkspaceIds.includes(data.currentCoupleId)) {
        updatedWorkspaceIds.push(data.currentCoupleId);
      }

      const finalWorkspaceIds =
        data.workspaceIds !== undefined ? data.workspaceIds : updatedWorkspaceIds;

      const payload: Record<string, unknown> = {
        uid: user.uid,
        workspaceIds: finalWorkspaceIds,
      };

      for (const [key, value] of Object.entries(data)) {
        if (key === 'workspaceIds') continue;
        if (value === undefined) {
          payload[key] = deleteField();
        } else {
          payload[key] = value;
        }
      }

      await setDoc(userDocRef, payload, { merge: true });
    },
    [user, profile?.workspaceIds]
  );

  const switchWorkspace = useCallback(
    async (workspaceId: string) => {
      if (!user) return;
      const userDocRef = doc(db, 'users', user.uid);
      await updateDoc(userDocRef, { currentCoupleId: workspaceId });
    },
    [user]
  );

  const clearCurrentWorkspace = useCallback(async () => {
    if (!user) return;
    const userDocRef = doc(db, 'users', user.uid);
    await updateDoc(userDocRef, { currentCoupleId: deleteField() });
  }, [user]);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        workspaces,
        loading,
        signIn,
        logout,
        updateProfile,
        switchWorkspace,
        clearCurrentWorkspace,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
