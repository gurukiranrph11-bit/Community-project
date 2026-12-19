"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { User } from "@supabase/supabase-js";
import {
  fetchFarmerProfile,
  upsertFarmerProfile,
  type FarmerProfile,
} from "@/lib/farmer-profile";
import {
  fetchSavedCalculations,
  insertSavedCalculation,
  removeSavedCalculation,
  type NewSavedCalculationInput,
  type SavedCalculation,
} from "@/lib/saved-calculations";
import { getSupabaseClient } from "@/lib/supabase";

interface AuthAndSavedContextValue {
  user: User | null;
  authLoading: boolean;
  farmerProfile: FarmerProfile | null;
  isLoadingProfile: boolean;
  setFarmerProfileState: (profile: FarmerProfile | null) => void;
  refreshFarmerProfile: () => Promise<void>;
  savedCalculations: SavedCalculation[];
  isLoadingSaved: boolean;
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  signOut: () => Promise<void>;
  saveCalculation: (
    input: Omit<NewSavedCalculationInput, "user_id">
  ) => Promise<{ ok: boolean; error: string | null }>;
  deleteCalculation: (id: string) => Promise<void>;
  pendingLoad: SavedCalculation | null;
  requestLoadCalculation: (calc: SavedCalculation) => void;
  clearPendingLoad: () => void;
  registerLoadHandler: (handler: (calc: SavedCalculation) => void) => () => void;
  isVoicePlaying: boolean;
  setIsVoicePlaying: (playing: boolean) => void;
  isVoiceLoading: boolean;
  setIsVoiceLoading: (loading: boolean) => void;
  hasVoiceHandler: boolean;
  registerVoiceHandler: (handler: () => void) => () => void;
  triggerVoiceReadout: () => void;
}

const AuthAndSavedContext = createContext<
  AuthAndSavedContextValue | undefined
>(undefined);

export function AuthAndSavedProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(() =>
    Boolean(getSupabaseClient())
  );
  const [farmerProfile, setFarmerProfile] = useState<FarmerProfile | null>(
    null
  );
  const [isLoadingProfile, setIsLoadingProfile] = useState<boolean>(false);
  const [savedCalculations, setSavedCalculations] = useState<
    SavedCalculation[]
  >([]);
  const [isLoadingSaved, setIsLoadingSaved] = useState<boolean>(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);
  const [pendingLoad, setPendingLoad] = useState<SavedCalculation | null>(null);
  const [isVoicePlaying, setIsVoicePlaying] = useState<boolean>(false);
  const [isVoiceLoading, setIsVoiceLoading] = useState<boolean>(false);
  const [hasVoiceHandler, setHasVoiceHandler] = useState<boolean>(false);
  const loadHandlerRef = useRef<((calc: SavedCalculation) => void) | null>(
    null
  );
  const voiceHandlerRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return;
    }

    let active = true;

    const hydrateUserData = async (currentUser: User) => {
      setIsLoadingSaved(true);
      setIsLoadingProfile(true);
      try {
        const [list, fetchedProfile] = await Promise.all([
          fetchSavedCalculations(currentUser.id),
          fetchFarmerProfile(currentUser.id),
        ]);

        let resolvedProfile = fetchedProfile;
        const googleName =
          (typeof currentUser.user_metadata?.full_name === "string" &&
            currentUser.user_metadata.full_name.trim()) ||
          (typeof currentUser.user_metadata?.name === "string" &&
            currentUser.user_metadata.name.trim()) ||
          null;
        const userEmail = currentUser.email?.trim() || null;

        const needsProfileUpsert =
          !fetchedProfile ||
          (Boolean(userEmail) && fetchedProfile.email !== userEmail) ||
          (Boolean(googleName) && !fetchedProfile.full_name);

        if (needsProfileUpsert) {
          const defaultCrop =
            fetchedProfile?.preferred_crop ||
            fetchedProfile?.preferred_commodities?.[0] ||
            list[0]?.commodity ||
            "Rice";

          const { data: upserted } = await upsertFarmerProfile({
            id: currentUser.id,
            phone: fetchedProfile?.phone ?? currentUser.phone ?? null,
            email: userEmail ?? fetchedProfile?.email ?? null,
            full_name: fetchedProfile?.full_name || googleName || null,
            preferred_district: fetchedProfile?.preferred_district ?? null,
            preferred_crop: defaultCrop,
            preferred_commodities:
              fetchedProfile?.preferred_commodities &&
              fetchedProfile.preferred_commodities.length > 0
                ? fetchedProfile.preferred_commodities
                : [defaultCrop],
            daily_email_alerts:
              fetchedProfile?.daily_email_alerts ??
              fetchedProfile?.daily_alerts_enabled ??
              true,
            daily_alerts_enabled:
              fetchedProfile?.daily_alerts_enabled ??
              fetchedProfile?.daily_email_alerts ??
              true,
            preferred_language: fetchedProfile?.preferred_language ?? "kn",
          });

          if (upserted) {
            resolvedProfile = upserted;
          }
        }

        if (active) {
          setSavedCalculations(list);
          setFarmerProfile(resolvedProfile);
        }
      } finally {
        if (active) {
          setIsLoadingSaved(false);
          setIsLoadingProfile(false);
        }
      }
    };

    const initSession = async () => {
      try {
        const { data, error } = await supabase.auth.getUser();
        const currentUser = error ? null : (data.user ?? null);

        if (!active) return;
        setUser(currentUser);

        if (currentUser) {
          await hydrateUserData(currentUser);
        }
      } finally {
        if (active) setAuthLoading(false);
      }
    };

    initSession();

    const { data: subscriptionData } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        if (!active) return;
        const nextUser = session?.user ?? null;
        setUser(nextUser);
        setAuthLoading(false);

        if (nextUser) {
          await hydrateUserData(nextUser);
        } else {
          setSavedCalculations([]);
          setFarmerProfile(null);
          setIsLoadingSaved(false);
          setIsLoadingProfile(false);
          setIsDrawerOpen(false);
        }
      }
    );

    return () => {
      active = false;
      subscriptionData.subscription.unsubscribe();
    };
  }, []);

  const refreshFarmerProfile = useCallback(async () => {
    if (!user) return;
    setIsLoadingProfile(true);
    try {
      const profile = await fetchFarmerProfile(user.id);
      setFarmerProfile(profile);
    } finally {
      setIsLoadingProfile(false);
    }
  }, [user]);

  const openDrawer = useCallback(() => setIsDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);

  const signOut = useCallback(async () => {
    if (typeof window !== "undefined") {
      window.sessionStorage.removeItem("kisanbhav_demo_mode");
    }
    const supabase = getSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setFarmerProfile(null);
    setSavedCalculations([]);
    setIsDrawerOpen(false);
  }, []);

  const saveCalculation = useCallback(
    async (input: Omit<NewSavedCalculationInput, "user_id">) => {
      if (!user) {
        return { ok: false, error: "Not signed in." };
      }
      const { data, error } = await insertSavedCalculation({
        ...input,
        user_id: user.id,
      });
      if (error || !data) {
        return { ok: false, error: error ?? "Save failed." };
      }
      setSavedCalculations((prev) => [data, ...prev]);
      return { ok: true, error: null };
    },
    [user]
  );

  const deleteCalculation = useCallback(async (id: string) => {
    const { error } = await removeSavedCalculation(id);
    if (!error) {
      setSavedCalculations((prev) => prev.filter((item) => item.id !== id));
    }
  }, []);

  const registerLoadHandler = useCallback(
    (handler: (calc: SavedCalculation) => void) => {
      loadHandlerRef.current = handler;
      return () => {
        if (loadHandlerRef.current === handler) {
          loadHandlerRef.current = null;
        }
      };
    },
    []
  );

  const requestLoadCalculation = useCallback((calc: SavedCalculation) => {
    setIsDrawerOpen(false);
    if (loadHandlerRef.current) {
      loadHandlerRef.current(calc);
    } else {
      setPendingLoad(calc);
    }
  }, []);

  const clearPendingLoad = useCallback(() => {
    setPendingLoad(null);
  }, []);

  const registerVoiceHandler = useCallback((handler: () => void) => {
    voiceHandlerRef.current = handler;
    setHasVoiceHandler(true);
    return () => {
      if (voiceHandlerRef.current === handler) {
        voiceHandlerRef.current = null;
        setHasVoiceHandler(false);
      }
    };
  }, []);

  const triggerVoiceReadout = useCallback(() => {
    voiceHandlerRef.current?.();
  }, []);

  const value = useMemo<AuthAndSavedContextValue>(
    () => ({
      user,
      authLoading,
      farmerProfile,
      isLoadingProfile,
      setFarmerProfileState: setFarmerProfile,
      refreshFarmerProfile,
      savedCalculations,
      isLoadingSaved,
      isDrawerOpen,
      openDrawer,
      closeDrawer,
      signOut,
      saveCalculation,
      deleteCalculation,
      pendingLoad,
      requestLoadCalculation,
      clearPendingLoad,
      registerLoadHandler,
      isVoicePlaying,
      setIsVoicePlaying,
      isVoiceLoading,
      setIsVoiceLoading,
      hasVoiceHandler,
      registerVoiceHandler,
      triggerVoiceReadout,
    }),
    [
      user,
      authLoading,
      farmerProfile,
      isLoadingProfile,
      refreshFarmerProfile,
      savedCalculations,
      isLoadingSaved,
      isDrawerOpen,
      openDrawer,
      closeDrawer,
      signOut,
      saveCalculation,
      deleteCalculation,
      pendingLoad,
      requestLoadCalculation,
      clearPendingLoad,
      registerLoadHandler,
      isVoicePlaying,
      isVoiceLoading,
      hasVoiceHandler,
      registerVoiceHandler,
      triggerVoiceReadout,
    ]
  );

  return (
    <AuthAndSavedContext.Provider value={value}>
      {children}
    </AuthAndSavedContext.Provider>
  );
}

export function useAuthAndSaved(): AuthAndSavedContextValue {
  const ctx = useContext(AuthAndSavedContext);
  if (!ctx) {
    throw new Error(
      "useAuthAndSaved must be used within an AuthAndSavedProvider"
    );
  }
  return ctx;
}
