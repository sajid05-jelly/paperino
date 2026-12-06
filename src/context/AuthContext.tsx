"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { User, onAuthStateChanged, signInWithPopup, signInWithRedirect, getRedirectResult, signOut } from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp, onSnapshot } from "firebase/firestore";
import { auth, db, googleProvider } from "@/lib/firebase";
import { PlanType, FeatureKey, getEffectivePlan, isFeatureAllowed, getCurrentMonthKey } from "@/lib/subscription";
import { getISTDateKey } from "@/lib/analyticsUtils";
import { shouldRunClientPlanSync } from "@/lib/syncPlanUtils";


interface UserCredits {
  pyqUsed: number;
  atsUsed: number;
  githubUsed: number;
  lastResetDate: string;
}

interface AuthContextType {
  user: User | null;
  isAdmin: boolean;
  isContributor: boolean;
  isBlocked: boolean;
  role: string;
  contributorLevel: "contributor" | "active" | "elite" | "";
  contributionPoints: number;
  uploads: number;
  isPremiumActive: boolean;
  plan: PlanType;
  isContributorPlus: boolean;
  razorpaySubscriptionId: string;
  razorpaySubscriptionStatus: string;
  premiumEndDate: any;
  premiumStartDate: any;
  loading: boolean;
  paperinoAvatar: string | null;
  avatarFrame: string | null;
  avatarCompanion: string | null;
  lastPulseReadAt: any; // Firestore Timestamp
  userCredits: UserCredits | null;
  canAccess: (feature: FeatureKey) => boolean;
  setPaperinoAvatar: (avatarId: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  isAdmin: false,
  isContributor: false,
  isBlocked: false,
  role: "student",
  contributorLevel: "",
  contributionPoints: 0,
  uploads: 0,
  isPremiumActive: false,
  plan: "free",
  isContributorPlus: false,
  razorpaySubscriptionId: "",
  razorpaySubscriptionStatus: "",
  premiumEndDate: null,
  premiumStartDate: null,
  loading: true,
  paperinoAvatar: null,
  avatarFrame: null,
  avatarCompanion: null,
  lastPulseReadAt: null,
  userCredits: null,
  canAccess: () => false,
  setPaperinoAvatar: async () => {},
  loginWithGoogle: async () => {},
  logout: async () => {},
});

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: ReactNode }) {
  const toProperCase = (str: string) => {
    if (!str) return "";
    return str
      .split(/\s+/)
      .map(word => {
        if (!word) return "";
        return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
      })
      .join(" ");
  };

  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isContributor, setIsContributor] = useState(false);
  const [isBlocked, setIsBlocked] = useState(false);
  const [role, setRole] = useState("student");
  const [contributorLevel, setContributorLevel] = useState<"contributor" | "active" | "elite" | "">("");
  const [contributionPoints, setContributionPoints] = useState(0);
  const [uploads, setUploads] = useState(0);
  const [isPremiumActive, setIsPremiumActive] = useState(false);
  const [plan, setPlan] = useState<PlanType>("free");
  const [isContributorPlus, setIsContributorPlus] = useState(false);
  const [razorpaySubscriptionId, setRazorpaySubscriptionId] = useState("");
  const [razorpaySubscriptionStatus, setRazorpaySubscriptionStatus] = useState("");
  const [premiumEndDate, setPremiumEndDate] = useState<any>(null);
  const [premiumStartDate, setPremiumStartDate] = useState<any>(null);
  const [paperinoAvatar, setPaperinoAvatarState] = useState<string | null>(null);
  const [avatarFrame, setAvatarFrame] = useState<string | null>(null);
  const [avatarCompanion, setAvatarCompanion] = useState<string | null>(null);
  const [lastPulseReadAt, setLastPulseReadAt] = useState<any>(null);
  const [userCredits, setUserCredits] = useState<UserCredits | null>(null);

  useEffect(() => {
    let unsubUserDoc: (() => void) | null = null;
    let unsubCreditsDoc: (() => void) | null = null;

    // Handle redirect result from mobile Google Sign In
    getRedirectResult(auth).then(async (result) => {
      if (result?.user) {
        // Redirect sign-in succeeded — onAuthStateChanged will handle the rest
        console.log("Redirect sign-in successful:", result.user.email);
      }
    }).catch((error) => {
      console.error("Redirect result error:", error);
    });

    const unsubscribeAuth = onAuthStateChanged(auth, async (currentUser) => {
      // Clean up previous document listeners
      if (unsubUserDoc) {
        unsubUserDoc();
        unsubUserDoc = null;
      }
      if (unsubCreditsDoc) {
        unsubCreditsDoc();
        unsubCreditsDoc = null;
      }

      setLoading(true);
      setUser(currentUser);
      
      // Safety timeout: Clear the loading screen if sync takes longer than 5 seconds
      const safetyTimeout = setTimeout(() => {
        setLoading(curr => {
          if (curr) {
            console.warn("[AuthContext] Auth loading state forced to false by safety timeout.");
            return false;
          }
          return curr;
        });
      }, 5000);
      
      const allowedAdmins = [
        "mohamedsajid.sa@gmail.com",
        "mohamedsajid.sa@gmail.com",
        "sudharajsekar2005@gmail.com",
        "admin.paperinoirfan27@gmail.com",
        "admin.paperinosam14@gmail.com",
        "gameplayitlifeitis@gmail.com",
        "gameplayitlifeis@gmail.com",
        "gameplayitlife@gmail.com",
        "dejasvini28@gmail.com",
        "kaushika13official@gmail.com"
      ];
      
      const envAdmins = process.env.NEXT_PUBLIC_ADMIN_EMAILS?.split(",") || [];
      const allAdmins = [...allowedAdmins, ...envAdmins].map(email => email.trim().toLowerCase());

      const userEmailClean = (currentUser?.email || "").trim().toLowerCase();
      let currentIsAdmin = !!currentUser && !!userEmailClean && allAdmins.includes(userEmailClean);
      
      if (currentUser) {
        // Guaranteed immediate lead admin elevation independent of Firestore latency/rules
        if (currentIsAdmin) {
          setIsAdmin(true);
          setRole("admin");
          setPlan("premium");
          setIsPremiumActive(true);
        }
        const userRef = doc(db, "users", currentUser.uid);
        let finalUserData: any = null;

        const profileCacheKey = `paperino_user_profile_${currentUser.uid}`;
        const USER_PROFILE_TTL_MS = 15 * 60 * 1000;

        // Check persistent localStorage & sessionStorage cache first
        const profileEmailCacheKey = currentUser.email ? `paperino_user_profile_email_${currentUser.email.toLowerCase()}` : null;
        if (typeof window !== "undefined") {
          try {
            const cachedRaw = sessionStorage.getItem(profileCacheKey);
            if (cachedRaw) {
              const cachedObj = JSON.parse(cachedRaw);
              if (cachedObj && (Date.now() - cachedObj.timestamp) < USER_PROFILE_TTL_MS) {
                finalUserData = cachedObj.data;
              }
            }
            if (!finalUserData) {
              const persistentRaw = localStorage.getItem(profileCacheKey) || (profileEmailCacheKey ? localStorage.getItem(profileEmailCacheKey) : null);
              if (persistentRaw) {
                const parsed = JSON.parse(persistentRaw);
                if (parsed && (parsed.uploads > 0 || parsed.plan !== "free" || parsed.points > 0 || parsed.role === "admin")) {
                  finalUserData = parsed;
                }
              }
            }
          } catch {}
        }

        const todayIstKey = getISTDateKey();
        const activeTouchKey = `paperino_active_touch_${currentUser.uid}_${todayIstKey}`;

        if (!finalUserData) {
          // 1. Preferred path: Fetch profile via Server Admin API (creates/heals doc & updates daily IST lastLogin)
          try {
            const token = await currentUser.getIdToken();
            const res = await fetch("/api/user/profile", {
              headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) {
              const json = await res.json();
              if (json?.user) {
                finalUserData = json.user;
                if (typeof window !== "undefined") {
                  try { sessionStorage.setItem(activeTouchKey, "1"); } catch {}
                }
              }
            }
          } catch (apiErr) {
            console.warn("[AuthContext] User profile API fetch notice:", apiErr);
          }
        } else if (typeof window !== "undefined") {
          // Profile served from cache: ping server Admin API once per IST calendar day so DAU never drops on blocked/slow clients
          try {
            if (!sessionStorage.getItem(activeTouchKey)) {
              currentUser.getIdToken().then((token) =>
                fetch("/api/user/profile", {
                  headers: { Authorization: `Bearer ${token}` }
                }).then((res) => {
                  if (res.ok) {
                    try { sessionStorage.setItem(activeTouchKey, "1"); } catch {}
                  }
                })
              ).catch(() => {});
            }
          } catch {}
        }

        if (!finalUserData) {
          try {
            const userSnap = await getDoc(userRef);
          if (!userSnap.exists()) {
            // Always create as "student" first (Firestore rules require role="student" on create)
            const newUserData = {
              displayName: toProperCase(currentUser.displayName || ""),
              email: (currentUser.email || "").toLowerCase(),
              role: "student",
              status: "active",
              points: 0,
              uploads: 0,
              seasonPoints: 0,
              seasonUploads: 0,
              lastPulseReadAt: new Date(0),
              createdAt: serverTimestamp(),
              lastLogin: serverTimestamp()
            };

            await setDoc(userRef, newUserData).catch(err => {
              console.warn("[AuthContext] Failed to create user profile in DB:", err);
            });

            if (currentIsAdmin) {
              await setDoc(userRef, { role: "admin" }, { merge: true }).catch(err => {
                console.warn("[AuthContext] Failed to promote to admin in DB:", err);
              });
              newUserData.role = "admin";
            }
            
            finalUserData = { ...newUserData, createdAt: new Date(), lastLogin: new Date() };
          } else {
            // Daily Active Users Tracking (update lastLogin max once per day)
            const data = userSnap.data();
            finalUserData = { ...data };

            if (currentIsAdmin && data.role !== "admin") {
              await setDoc(userRef, { role: "admin" }, { merge: true }).catch(err => {
                console.warn("[AuthContext] Failed to promote to admin in DB:", err);
              });
              finalUserData.role = "admin";
            }
            
            const now = new Date();
            const lastLoginDate = data.lastLogin?.toDate ? data.lastLogin.toDate() : new Date(0);
            if (
              lastLoginDate.getDate() !== now.getDate() ||
              lastLoginDate.getMonth() !== now.getMonth() ||
              lastLoginDate.getFullYear() !== now.getFullYear()
            ) {
              await setDoc(userRef, { lastLogin: serverTimestamp() }, { merge: true }).catch(err => {
                console.warn("[AuthContext] Failed to update lastLogin in DB:", err);
              });
              finalUserData.lastLogin = now;
            }
          }
        } catch (error) {
          console.warn("[AuthContext] Notice checking/creating user profile fallback:", error);
          if (currentIsAdmin) {
            finalUserData = {
              displayName: toProperCase(currentUser.displayName || "Admin"),
              email: (currentUser.email || "").toLowerCase(),
              role: "admin",
              plan: "premium",
              status: "active"
            };
          } else {
            // Fallback to custom claims if DB is down/quota exceeded
            try {
              const tokenResult = await currentUser.getIdTokenResult();
              if (tokenResult.claims && tokenResult.claims.plan) {
                console.log("Using fallback claims for plan:", tokenResult.claims.plan);
                finalUserData = {
                  role: "student",
                  plan: tokenResult.claims.plan,
                  razorpaySubscriptionId: tokenResult.claims.razorpaySubscriptionId,
                  razorpaySubscriptionStatus: tokenResult.claims.razorpaySubscriptionStatus
                };
              }
            } catch (claimErr) {}
          }

          if (!finalUserData) {
            const cachedAvatar = typeof window !== "undefined" && currentUser?.uid ? localStorage.getItem(`paperino_avatar_${currentUser.uid}`) : null;
            const cachedTheme = typeof window !== "undefined" ? localStorage.getItem("paperino-theme") : null;
            const persistentRaw = typeof window !== "undefined" ? (localStorage.getItem(profileCacheKey) || (profileEmailCacheKey ? localStorage.getItem(profileEmailCacheKey) : null)) : null;
            if (persistentRaw) {
              try {
                const parsed = JSON.parse(persistentRaw);
                if (parsed && (parsed.uploads > 0 || parsed.plan !== "free" || parsed.points > 0 || parsed.role === "admin")) {
                  finalUserData = parsed;
                }
              } catch {}
            }
            if (!finalUserData) {
              finalUserData = {
                displayName: toProperCase(currentUser.displayName || ""),
                email: (currentUser.email || "").toLowerCase(),
                role: currentIsAdmin ? "admin" : "student",
                plan: currentIsAdmin ? "premium" : "free",
                paperinoAvatar: cachedAvatar,
                theme: cachedTheme,
                uploads: 0,
                status: "active"
              };
            }
          }
          clearTimeout(safetyTimeout);
        }

        }

        if (finalUserData && typeof window !== "undefined") {
          try {
            sessionStorage.setItem(profileCacheKey, JSON.stringify({
              data: finalUserData,
              timestamp: Date.now()
            }));
            if (finalUserData.uploads > 0 || finalUserData.plan !== "free" || finalUserData.points > 0 || finalUserData.role === "admin") {
              localStorage.setItem(profileCacheKey, JSON.stringify(finalUserData));
              if (profileEmailCacheKey) {
                localStorage.setItem(profileEmailCacheKey, JSON.stringify(finalUserData));
              }
            }
          } catch {}
        }

        // Apply the fetched data to state without doing a second Firestore read
        try {
          if (finalUserData) {
            const data = finalUserData;
            const cachedAvatar = typeof window !== "undefined" && user?.uid ? localStorage.getItem(`paperino_avatar_${user.uid}`) : null;
            setPaperinoAvatarState(data.paperinoAvatar || cachedAvatar || null);
            setAvatarFrame(data.avatarFrame || null);
            setAvatarCompanion(data.avatarCompanion || null);
            setLastPulseReadAt(data.lastPulseReadAt || new Date(0));
            
            const isBlockedUser = data.status === "blocked";
            const isAdminUser = data.role === "admin" || currentIsAdmin;
            const hasUploads = (data.uploads || 0) >= 1;
            
            // Determing contributorLevel dynamically or from DB field
            let level = data.contributorLevel || "";
            if (!level && hasUploads) {
              const count = data.uploads || 0;
              level = count >= 20 ? "elite" : count >= 5 ? "active" : "contributor";
            }

            setContributorLevel(level);
            setContributionPoints(Math.max(0, data.contributionPoints || 0));
            setUploads(Math.max(0, data.uploads || 0));
            setPremiumStartDate(data.premiumStartDate || null);
            setPremiumEndDate(data.premiumEndDate || null);
            setRazorpaySubscriptionId(data.razorpaySubscriptionId || "");
            setRazorpaySubscriptionStatus(data.razorpaySubscriptionStatus || "");

            // Calculate effective plan & contributor plus eligibility centrally
            const { plan: effectivePlan, isContributorPlus: contribPlus } = getEffectivePlan({
              ...data,
              role: isAdminUser ? "admin" : (data.role || "student")
            });
            setPlan(effectivePlan);
            setIsContributorPlus(contribPlus);

            let activePremium = false;
            if (false && data.premiumEndDate) {
              const now = new Date();
              const end = data.premiumEndDate.toDate ? data.premiumEndDate.toDate() : new Date(data.premiumEndDate);
              if (now <= end) {
                activePremium = true;
              }
            }
            if (effectivePlan === "plus" || effectivePlan === "pro" || effectivePlan === "premium") {
              activePremium = true;
            }
            setIsPremiumActive(activePremium);

            setIsAdmin(isAdminUser);
            setIsContributor(hasUploads);
            setIsBlocked(isBlockedUser);
            setRole(data.role || "student");

            if (isBlockedUser) {
              await signOut(auth);
              setUser(null);
            }

            // --- OVERRIDE WITH CUSTOM CLAIMS ---
            // If the user paid recently but Firestore didn't update or read from stale cache,
            // the signed custom claims from the server are the ultimate source of truth.
            try {
              const tokenResult = await currentUser.getIdTokenResult();
              const claimSubStatus = ((tokenResult.claims?.razorpaySubscriptionStatus as string) || "").toLowerCase();
              const isClaimCancelled = ["cancelled", "canceled", "halted", "completed", "expired", "inactive"].includes(claimSubStatus);
              const claimExpiryMs = typeof tokenResult.claims?.premiumEndDateMs === 'number' ? (tokenResult.claims.premiumEndDateMs as number) : null;
              const isClaimExpired = claimExpiryMs !== null && Date.now() > claimExpiryMs;
              if (!isClaimCancelled && !isClaimExpired && tokenResult.claims && tokenResult.claims.plan && tokenResult.claims.plan !== "free") {
                const claimPlan = tokenResult.claims.plan as PlanType;
                console.log("Server Claims override plan to:", claimPlan);
                setPlan(claimPlan);
                setIsPremiumActive(true);
                setRazorpaySubscriptionId(tokenResult.claims.razorpaySubscriptionId as string || "");
                setRazorpaySubscriptionStatus(tokenResult.claims.razorpaySubscriptionStatus as string || "");
              }
              // Self-healing & Profile Recovery: throttled to once per 30 mins per session
              // so page navigations and refreshes do not burn Firestore quota.
              const syncSessionKey = `paperino_sync_plan_ts_${currentUser.uid}`;
              const lastSyncTs =
                typeof window !== "undefined" ? sessionStorage.getItem(syncSessionKey) : null;

              if (shouldRunClientPlanSync(lastSyncTs)) {
                currentUser.getIdToken().then(token => {
                  fetch("/api/user/sync-plan", {
                    method: "POST",
                    headers: {
                      "Content-Type": "application/json",
                      "Authorization": `Bearer ${token}`
                    }
                  })
                    .then(r => r.json())
                    .then(syncData => {
                      if (typeof window !== "undefined") {
                        try { sessionStorage.setItem(syncSessionKey, Date.now().toString()); } catch {}
                      }
                      if (syncData.success && syncData.status === "auto_healed") {
                        if (syncData.plan && syncData.plan !== "free") {
                          setPlan(syncData.plan as PlanType);
                          setIsPremiumActive(true);
                        }
                        if (syncData.isContributorPlus) {
                          setIsContributorPlus(true);
                          setIsContributor(true);
                        }
                        if (typeof syncData.uploads === "number" && syncData.uploads > 0) {
                          setUploads(syncData.uploads);
                          setIsContributor(true);
                          const count = syncData.uploads;
                          setContributorLevel(count >= 20 ? "elite" : count >= 5 ? "active" : "contributor");
                        }
                        if (typeof syncData.contributionPoints === "number" && syncData.contributionPoints > 0) {
                          setContributionPoints(syncData.contributionPoints);
                        }
                        if (syncData.paperinoAvatar) {
                          setPaperinoAvatarState(syncData.paperinoAvatar);
                          if (typeof window !== "undefined") {
                            try {
                              localStorage.setItem(`paperino_avatar_${currentUser.uid}`, syncData.paperinoAvatar);
                            } catch {}
                          }
                        }
                        if (syncData.avatarFrame) {
                          setAvatarFrame(syncData.avatarFrame);
                        }
                        if (syncData.avatarCompanion) {
                          setAvatarCompanion(syncData.avatarCompanion);
                        }
                        if (syncData.theme && typeof window !== "undefined") {
                          try {
                            localStorage.setItem("paperino-theme", syncData.theme);
                            if (syncData.theme === "cosmic-violet") {
                              document.documentElement.removeAttribute("data-theme");
                            } else {
                              document.documentElement.setAttribute("data-theme", syncData.theme);
                            }
                          } catch {}
                        }
                        if (syncData.claimsUpdated) {
                          currentUser.getIdToken(true).catch(() => {});
                        }
                      }
                    })
                    .catch(() => {});
                }).catch(() => {});
              }
            } catch (e) {}

          }
          clearTimeout(safetyTimeout);
          setLoading(false);
        } catch (err) {
          console.error("User doc fetch error:", err);
          clearTimeout(safetyTimeout);
          setLoading(false);
        }


        // Subscribe to real-time user credits
        const monthKey = getCurrentMonthKey();
        const creditsCacheKey = `paperino_credits_${currentUser.uid}_${monthKey}`;
        if (typeof window !== "undefined") {
          try {
            const cachedCredits = sessionStorage.getItem(creditsCacheKey);
            if (cachedCredits) {
              setUserCredits(JSON.parse(cachedCredits));
            }
          } catch {}
        }

        const usageRef = doc(db, "user_monthly_usage", `${currentUser.uid}_${monthKey}`);
        unsubCreditsDoc = onSnapshot(usageRef, (snap) => {
          let credits: UserCredits;
          if (snap.exists()) {
            const data = snap.data();
            credits = {
              pyqUsed: data.pyqAnalyzer || 0,
              atsUsed: data.ats || 0,
              githubUsed: data.githubIntelligence || 0,
              lastResetDate: monthKey,
            };
          } else {
            credits = { pyqUsed: 0, atsUsed: 0, githubUsed: 0, lastResetDate: monthKey };
          }
          setUserCredits(credits);
          if (typeof window !== "undefined") {
            try {
              sessionStorage.setItem(creditsCacheKey, JSON.stringify(credits));
            } catch {}
          }
        }, (err) => {
          console.warn("[AuthContext] Usage listener error:", err);
        });

      } else {
        clearTimeout(safetyTimeout);
        setPaperinoAvatarState(null);
        setAvatarFrame(null);
        setAvatarCompanion(null);
        setLastPulseReadAt(null);
        setUserCredits(null);
        setIsAdmin(false);
        setIsContributor(false);
        setIsBlocked(false);
        setRole("student");
        setContributorLevel("");
        setContributionPoints(0);
        setUploads(0);
        setIsPremiumActive(false);
        setPlan("free");
        setIsContributorPlus(false);
        setRazorpaySubscriptionId("");
        setRazorpaySubscriptionStatus("");
        setPremiumStartDate(null);
        setPremiumEndDate(null);
        setLoading(false);
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubUserDoc) unsubUserDoc();
      if (unsubCreditsDoc) unsubCreditsDoc();
    };
  }, []);

  const [showTimeoutWarning, setShowTimeoutWarning] = useState(false);
  const [countdown, setCountdown] = useState(60);

  useEffect(() => {
    if (!user || typeof window === "undefined") return;

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState && document.visibilityState !== "visible") return;
      const todayKey = `paperino_active_touch_${user.uid}_${getISTDateKey()}`;
      if (!sessionStorage.getItem(todayKey)) {
        user.getIdToken().then((token) =>
          fetch("/api/user/profile", {
            headers: { Authorization: `Bearer ${token}` }
          }).then((res) => {
            if (res.ok) {
              try { sessionStorage.setItem(todayKey, "1"); } catch {}
            }
          })
        ).catch(() => {});
      }
    };

    window.addEventListener("focus", handleVisibilityOrFocus);
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);
    return () => {
      window.removeEventListener("focus", handleVisibilityOrFocus);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
    };
  }, [user]);

  useEffect(() => {
    if (!user) {
      setShowTimeoutWarning(false);
      return;
    }

    let inactivityTimeout: NodeJS.Timeout;

    const resetInactivityTimer = () => {
      if (showTimeoutWarning) return;
      clearTimeout(inactivityTimeout);
      
      inactivityTimeout = setTimeout(() => {
        const hasActiveUploads = typeof window !== "undefined" && (window as any).__activeUploads;
        const hasActiveDownloads = typeof window !== "undefined" && (window as any).__activeDownloads;
        
        if (hasActiveUploads || hasActiveDownloads) {
          resetInactivityTimer();
        } else {
          setShowTimeoutWarning(true);
          setCountdown(60);
        }
      }, 15 * 60 * 1000);
    };

    const events = ["mousemove", "keydown", "click", "scroll", "touchstart"];
    const handleEvent = () => resetInactivityTimer();
    
    events.forEach(event => {
      window.addEventListener(event, handleEvent);
    });

    resetInactivityTimer();

    return () => {
      clearTimeout(inactivityTimeout);
      events.forEach(event => {
        window.removeEventListener(event, handleEvent);
      });
    };
  }, [user, showTimeoutWarning]);

  useEffect(() => {
    if (!showTimeoutWarning) return;

    const countdownInterval = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          clearInterval(countdownInterval);
          logout();
          setShowTimeoutWarning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(countdownInterval);
  }, [showTimeoutWarning]);

  const savePaperinoAvatar = async (avatarId: string) => {
    if (!user) return;
    // Optimistic update: set state and localStorage immediately so UI is responsive and never hangs
    setPaperinoAvatarState(avatarId);
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(`paperino_avatar_${user.uid}`, avatarId);
      } catch {}
    }
    try {
      const token = await user.getIdToken();
      fetch("/api/user/profile", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          paperinoAvatar: avatarId,
          displayName: toProperCase(user.displayName || ""),
          email: user.email,
        })
      }).catch(() => {});
    } catch {}
    try {
      const userRef = doc(db, "users", user.uid);
      await setDoc(userRef, {
        paperinoAvatar: avatarId,
        displayName: toProperCase(user.displayName || ""),
        email: user.email,
        lastLogin: serverTimestamp()
      }, { merge: true });
    } catch (error) {
      console.warn("[AuthContext] Avatar Firestore write notice:", error);
    }
  };

  const loginWithGoogle = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error: any) {
      if (
        error?.code === 'auth/popup-blocked' ||
        error?.code === 'auth/popup-closed-by-user' ||
        error?.code === 'auth/cancelled-popup-request'
      ) {
        try {
          await signInWithRedirect(auth, googleProvider);
        } catch (redirectError) {
          console.error("Redirect sign-in also failed:", redirectError);
        }
      } else {
        console.error("Error logging in with Google:", error);
      }
    }
  };

  const logout = async () => {
    try {
      if (user) {
        try {
          sessionStorage.removeItem(`paperino_user_profile_${user.uid}`);
        } catch {}
      }
      await signOut(auth);
    } catch (error) {
      console.error("Error logging out:", error);
    }
  };

  const handleContinueSession = () => {
    setShowTimeoutWarning(false);
    setCountdown(60);
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      isAdmin, 
      isContributor,
      isBlocked,
      role,
      contributorLevel,
      contributionPoints,
      uploads,
      isPremiumActive,
      plan,
      isContributorPlus,
      canAccess: (feature: FeatureKey) => isAdmin || isFeatureAllowed(plan, feature),
      razorpaySubscriptionId,
      razorpaySubscriptionStatus,
      premiumEndDate,
      premiumStartDate,
      loading, 
      paperinoAvatar, 
      avatarFrame,
      avatarCompanion,
      lastPulseReadAt,
      userCredits,
      setPaperinoAvatar: savePaperinoAvatar, 
      loginWithGoogle, 
      logout 
    }}>
      {children}
      {showTimeoutWarning && (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in duration-300">
          <div className="relative w-full max-w-md bg-[#0a0714] border border-purple-500/20 rounded-[2rem] p-8 text-center shadow-[0_0_50px_rgba(139,92,246,0.2)]">
            <div className="w-16 h-16 bg-purple-500/10 border border-purple-500/20 rounded-2xl flex items-center justify-center mx-auto mb-6 text-purple-400">
              <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="animate-bounce"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
            </div>
            <h3 className="text-xl font-bold text-white mb-2">Session Expiring Soon</h3>
            <p className="text-gray-400 text-sm mb-6 leading-relaxed">
              For your security, your session will automatically log out in <span className="text-purple-400 font-bold">{countdown} seconds</span> due to inactivity.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <button 
                onClick={handleContinueSession}
                className="flex-1 bg-purple-600 hover:bg-purple-500 text-white font-bold py-3 px-4 rounded-xl transition-all shadow-[0_0_15px_rgba(139,92,246,0.3)] hover:shadow-[0_0_25px_rgba(139,92,246,0.5)] cursor-pointer"
              >
                Continue Session
              </button>
              <button 
                onClick={() => { logout(); setShowTimeoutWarning(false); }}
                className="flex-1 bg-white/5 hover:bg-white/10 text-white border border-white/10 font-bold py-3 px-4 rounded-xl transition-all cursor-pointer"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </AuthContext.Provider>
  );
}
