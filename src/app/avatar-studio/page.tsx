"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { usePlanGate } from "@/context/PlanGateContext";
import UserAvatar, { AVATARS } from "@/components/UserAvatar";
import CompanionVisual from "@/components/CompanionVisual";
import { FRAMES, COMPANIONS, ACHIEVEMENTS } from "@/lib/gamification";
import { Trophy, Award, Check, Lock, UserCheck, LogIn } from "lucide-react";
import Link from "next/link";
import SafeBackButton from "@/components/SafeBackButton";

export default function AvatarStudioPage() {
  const {
    user,
    isAdmin,
    plan,
    loading: authLoading,
    canAccess,
    paperinoAvatar,
    avatarFrame,
    avatarCompanion,
    setPaperinoAvatar,
  } = useAuth();
  const { showPlanGate } = usePlanGate();

  // Customization State
  const [equippedAvatar, setEquippedAvatar] = useState(paperinoAvatar || "pen-paper");
  const [equippedFrame, setEquippedFrame] = useState(avatarFrame || "none");
  const [equippedCompanion, setEquippedCompanion] = useState(avatarCompanion || "none");
  const [unlockedFrames, setUnlockedFrames] = useState<string[]>(() => FRAMES.map((f) => f.id));
  const [unlockedCompanions, setUnlockedCompanions] = useState<string[]>(() => COMPANIONS.map((c) => c.id));

  // Stats & Progress
  const [uploadsCount, setUploadsCount] = useState(0);
  const [approvedUploads, setApprovedUploads] = useState(0);

  // Preview State
  const [previewAvatar, setPreviewAvatar] = useState(paperinoAvatar || "pen-paper");
  const [previewFrame, setPreviewFrame] = useState(avatarFrame || "none");
  const [previewCompanion, setPreviewCompanion] = useState(avatarCompanion || "none");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"avatar" | "frames" | "companions" | "achievements">("avatar");

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    const fetchUserData = async () => {
      try {
        const token = await user.getIdToken();
        const res = await fetch("/api/user/profile", {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        });

        if (res.ok && !cancelled) {
          const json = await res.json();
          const data = json?.user || {};

          const nextAvatar = data.paperinoAvatar || paperinoAvatar || "pen-paper";
          const nextFrame = data.avatarFrame || avatarFrame || "none";
          const nextComp = data.avatarCompanion || avatarCompanion || "none";

          setEquippedAvatar(nextAvatar);
          setPreviewAvatar(nextAvatar);
          setEquippedFrame(nextFrame);
          setPreviewFrame(nextFrame);
          setEquippedCompanion(nextComp);
          setPreviewCompanion(nextComp);

          setUploadsCount(data.uploadsCount || data.uploads || 0);
          setApprovedUploads(data.approvedUploads || 0);
        }

        setUnlockedFrames(FRAMES.map((f) => f.id));
        setUnlockedCompanions(COMPANIONS.map((c) => c.id));
      } catch (err) {
        console.warn("Failed to load avatar studio profile:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchUserData();
    return () => {
      cancelled = true;
    };
  }, [authLoading, user, paperinoAvatar, avatarFrame, avatarCompanion]);

  const handleEquip = async () => {
    if (!user) return;
    setSaveError(null);

    if (!isAdmin) {
      if (previewAvatar !== "pen-paper" && !canAccess("avatarChange")) {
        showPlanGate("Avatar Customization", "plus", "Change your avatar icon to express your unique style.");
        return;
      }
      if (previewFrame !== "none" && !canAccess("profileFrame")) {
        showPlanGate("Profile Frames", "pro", "Add crisp editorial frames around your avatar.");
        return;
      }
      if (previewCompanion !== "none" && !canAccess("profileCompanions")) {
        showPlanGate("Profile Companions", "premium", "Equip animated companions that appear alongside your avatar.");
        return;
      }
    }

    setSaving(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch("/api/user/profile", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          paperinoAvatar: previewAvatar,
          avatarFrame: previewFrame,
          avatarCompanion: previewCompanion,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData?.error || "Failed to save customizations");
      }

      if (setPaperinoAvatar) {
        await setPaperinoAvatar(previewAvatar);
      }
      setEquippedAvatar(previewAvatar);
      setEquippedFrame(previewFrame);
      setEquippedCompanion(previewCompanion);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err: any) {
      setSaveError(err?.message || "Could not save customizations. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[65vh] flex flex-col items-center justify-center bg-transparent text-[#52525B] gap-3">
        <div className="w-10 h-10 border-2 border-[#1E3A2F] border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-medium">Loading Profile Studio...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-[65vh] flex items-center justify-center px-4 py-16 bg-transparent">
        <div className="max-w-md w-full rounded-2xl border border-[#E5E7EB] border-t-4 border-t-[#1E3A2F] bg-[#FFFFFF] p-8 text-center shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-[#F0F4F2] border border-[#1E3A2F]/15 flex items-center justify-center mx-auto mb-5">
            <Lock size={20} className="text-[#1E3A2F]" />
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl text-[#111827] mb-2">
            Sign in required
          </h1>
          <p className="text-sm text-[#52525B] mb-6 leading-relaxed">
            Log in with your Paperino account to customize your avatar, frame, and profile companions.
          </p>
          <Link
            href="/login"
            className="inline-flex items-center justify-center gap-2 w-full py-3 px-5 rounded-xl bg-[#1E3A2F] hover:bg-[#142921] text-white font-semibold text-sm transition-colors shadow-xs"
          >
            <LogIn size={16} />
            <span>Log in to Continue</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 bg-transparent text-[#111827]">
      {/* Header Back Button */}
      <div className="flex flex-wrap items-center gap-4">
        <SafeBackButton fallbackUrl="/" />
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFFFFF] border border-[#E5E7EB] text-[11px] font-semibold uppercase tracking-widest mb-2 shadow-xs">
            <UserCheck size={12} className="text-[#D4AF37]" />
            <span className="bg-[linear-gradient(110deg,#9E7600_0%,#D4AF37_50%,#A67C00_100%)] bg-clip-text text-transparent">
              Profile Identity
            </span>
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl text-[#111827] tracking-tight">
            Avatar Frame{" "}
            <span className="italic inline-block pr-1.5 bg-[linear-gradient(120deg,#A67C00_0%,#E3B92B_32%,#F7D959_50%,#C89A0E_68%,#E8C33C_86%,#997000_100%)] bg-clip-text text-transparent">
              Studio
            </span>
          </h1>
          <p className="text-sm text-[#52525B] mt-1">
            Customize your profile avatar, editorial borders, and companions.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
        {/* Left Side: Avatar Live Preview Panel */}
        <div className="rounded-2xl border border-[#E5E7EB] border-t-4 border-t-[#1E3A2F] bg-[#FFFFFF] p-7 shadow-xs flex flex-col items-center text-center h-fit">
          <h2 className="font-serif text-xl text-[#111827] mb-6">Live Identity Preview</h2>

          <div className="w-full py-7 rounded-2xl bg-[#F0F4F2] border border-[#E5E7EB] flex items-center justify-center mb-6">
            <UserAvatar
              avatarId={previewAvatar}
              frameId={previewFrame}
              companionId={previewCompanion}
              size={48}
              className="scale-125"
              plan={plan}
            />
          </div>

          <div className="space-y-2 mb-7">
            <div className="text-lg font-bold text-[#111827] flex items-center justify-center gap-2">
              {user?.displayName || "Scholar"}
            </div>
            <div className="flex items-center justify-center gap-2">
              {plan === "premium" ? (
                <span className="text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-[#FFFBEB] text-[#B8890D] border border-[#D4AF37]/50">
                  PREMIUM PLAN
                </span>
              ) : isAdmin ? (
                <span className="text-[10px] font-semibold uppercase tracking-wider px-3 py-1 rounded-full bg-[#F0F4F2] text-[#1E3A2F] border border-[#1E3A2F]/20">
                  ADMIN ACCESS
                </span>
              ) : (
                <span className="text-[10px] font-semibold uppercase tracking-wider px-3 py-1 rounded-full bg-[#FAFAFA] text-[#52525B] border border-[#E5E7EB]">
                  FREE PLAN
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleEquip}
            disabled={
              saving ||
              (previewAvatar === equippedAvatar &&
                previewFrame === equippedFrame &&
                previewCompanion === equippedCompanion)
            }
            className="w-full py-3.5 px-5 rounded-xl bg-[#1E3A2F] hover:bg-[#142921] text-white font-semibold text-sm transition-colors shadow-xs disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
          >
            {saving ? "Saving..." : saveSuccess ? "✓ Equipped!" : "Equip Customizations"}
          </button>

          {saveSuccess && (
            <div className="mt-3 text-center text-xs text-[#1E3A2F] font-semibold bg-[#F0F4F2] border border-[#1E3A2F]/20 px-3 py-2 rounded-lg w-full">
              Customizations equipped successfully!
            </div>
          )}

          {saveError && (
            <div className="mt-3 text-center text-xs text-red-700 font-medium bg-red-50 border border-red-200 px-3 py-2 rounded-lg w-full">
              {saveError}
            </div>
          )}
        </div>

        {/* Right Side: Selections & Customizations Tabs */}
        <div className="lg:col-span-2">
          <div className="rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] p-6 sm:p-7 shadow-xs">
            {/* Tabs Selector */}
            <div className="flex gap-2 p-1.5 bg-[#FAFAFA] border border-[#E5E7EB] rounded-xl mb-6 overflow-x-auto">
              <button
                type="button"
                onClick={() => setActiveTab("avatar")}
                className={`flex-1 py-2.5 px-4 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === "avatar"
                    ? "bg-[#1E3A2F] text-white shadow-xs"
                    : "text-[#52525B] hover:text-[#111827] hover:bg-[#FFFFFF]"
                }`}
              >
                Avatar
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("frames")}
                className={`flex-1 py-2.5 px-4 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === "frames"
                    ? "bg-[#1E3A2F] text-white shadow-xs"
                    : "text-[#52525B] hover:text-[#111827] hover:bg-[#FFFFFF]"
                }`}
              >
                Avatar Frames
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("companions")}
                className={`flex-1 py-2.5 px-4 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === "companions"
                    ? "bg-[#1E3A2F] text-white shadow-xs"
                    : "text-[#52525B] hover:text-[#111827] hover:bg-[#FFFFFF]"
                }`}
              >
                Paperino Companions
              </button>
            </div>

            {/* TAB CONTENT: AVATAR */}
            {activeTab === "avatar" && (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {AVATARS.map((avatar) => {
                  const isPreviewed = previewAvatar === avatar.id;
                  const isEquipped = equippedAvatar === avatar.id;
                  const Icon = avatar.icon;

                  return (
                    <button
                      type="button"
                      key={avatar.id}
                      onClick={() => setPreviewAvatar(avatar.id)}
                      className={`relative flex flex-col items-center p-5 rounded-xl border text-center transition-all cursor-pointer ${
                        isEquipped
                          ? "border-[#1E3A2F] bg-[#F0F4F2] ring-1 ring-[#1E3A2F]/20"
                          : isPreviewed
                            ? "border-[#D4AF37] bg-[#FFFBEB]"
                            : "border-[#E5E7EB] bg-[#FAFAFA] hover:border-[#1E3A2F]/40 hover:bg-[#FFFFFF]"
                      }`}
                    >
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center mb-3 ${avatar.bg} border border-[#E5E7EB]`}>
                        <Icon size={20} className={avatar.color} />
                      </div>
                      <span className="text-xs font-semibold text-[#111827] mb-1.5">{avatar.name}</span>
                      {isEquipped ? (
                        <span className="text-[10px] text-white font-semibold bg-[#1E3A2F] px-2.5 py-0.5 rounded-full inline-flex items-center gap-1">
                          <Check size={10} /> Equipped
                        </span>
                      ) : isPreviewed ? (
                        <span className="text-[10px] text-[#B8890D] font-semibold bg-[#FFFFFF] border border-[#D4AF37]/50 px-2.5 py-0.5 rounded-full">
                          Selected
                        </span>
                      ) : (
                        <span className="text-[10px] text-[#52525B] font-medium">Available</span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {/* TAB CONTENT: FRAMES */}
            {activeTab === "frames" && (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {FRAMES.map((frame) => {
                  const isUnlocked = unlockedFrames.includes(frame.id);
                  const isPreviewed = previewFrame === frame.id;
                  const isEquipped = equippedFrame === frame.id;

                  return (
                    <button
                      type="button"
                      key={frame.id}
                      onClick={() => isUnlocked && setPreviewFrame(frame.id)}
                      disabled={!isUnlocked}
                      className={`relative flex flex-col items-center p-5 rounded-xl border text-center transition-all cursor-pointer ${
                        isEquipped
                          ? "border-[#1E3A2F] bg-[#F0F4F2] ring-1 ring-[#1E3A2F]/20"
                          : isPreviewed
                            ? "border-[#D4AF37] bg-[#FFFBEB]"
                            : "border-[#E5E7EB] bg-[#FAFAFA] hover:border-[#1E3A2F]/40 hover:bg-[#FFFFFF]"
                      } ${!isUnlocked ? "opacity-50 cursor-not-allowed" : ""}`}
                    >
                      <UserAvatar
                        avatarId={previewAvatar}
                        frameId={frame.id}
                        size={12}
                        className="mb-4"
                      />
                      <span className="text-xs font-semibold text-[#111827] mb-1.5">{frame.name}</span>

                      {isEquipped ? (
                        <span className="text-[10px] text-white font-semibold bg-[#1E3A2F] px-2.5 py-0.5 rounded-full inline-flex items-center gap-1">
                          <Check size={10} /> Equipped
                        </span>
                      ) : isPreviewed ? (
                        <span className="text-[10px] text-[#B8890D] font-semibold bg-[#FFFFFF] border border-[#D4AF37]/50 px-2.5 py-0.5 rounded-full">
                          Selected
                        </span>
                      ) : (
                        <span className="text-[10px] text-[#52525B] font-medium">Available</span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {/* TAB CONTENT: COMPANIONS */}
            {activeTab === "companions" && (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {COMPANIONS.map((comp) => {
                  const isUnlocked = unlockedCompanions.includes(comp.id);
                  const isPreviewed = previewCompanion === comp.id;
                  const isEquipped = equippedCompanion === comp.id;

                  return (
                    <button
                      type="button"
                      key={comp.id}
                      onClick={() => isUnlocked && setPreviewCompanion(comp.id)}
                      disabled={!isUnlocked}
                      className={`relative flex flex-col items-center p-5 rounded-xl border text-center transition-all cursor-pointer ${
                        isEquipped
                          ? "border-[#1E3A2F] bg-[#F0F4F2] ring-1 ring-[#1E3A2F]/20"
                          : isPreviewed
                            ? "border-[#D4AF37] bg-[#FFFBEB]"
                            : "border-[#E5E7EB] bg-[#FAFAFA] hover:border-[#1E3A2F]/40 hover:bg-[#FFFFFF]"
                      } ${!isUnlocked ? "opacity-50 cursor-not-allowed" : ""}`}
                    >
                      <div className="mb-4 h-12 flex items-center justify-center">
                        {comp.id === "none" ? (
                          <span className="text-[#52525B] font-semibold text-xs border border-[#E5E7EB] bg-[#FFFFFF] rounded-full w-10 h-10 flex items-center justify-center">
                            None
                          </span>
                        ) : (
                          <CompanionVisual id={comp.id} className="w-12 h-12" />
                        )}
                      </div>
                      <span className="text-xs font-semibold text-[#111827] mb-1.5">{comp.name}</span>

                      {isEquipped ? (
                        <span className="text-[10px] text-white font-semibold bg-[#1E3A2F] px-2.5 py-0.5 rounded-full inline-flex items-center gap-1">
                          <Check size={10} /> Equipped
                        </span>
                      ) : isPreviewed ? (
                        <span className="text-[10px] text-[#B8890D] font-semibold bg-[#FFFFFF] border border-[#D4AF37]/50 px-2.5 py-0.5 rounded-full">
                          Selected
                        </span>
                      ) : (
                        <span className="text-[10px] text-[#52525B] font-medium">Available</span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {/* TAB CONTENT: ACHIEVEMENTS */}
            {activeTab === "achievements" && (
              <div className="space-y-4">
                {ACHIEVEMENTS.map((ach) => {
                  const isCompleted = ach.check({ approvedUploads, uploadsCount });

                  return (
                    <div
                      key={ach.id}
                      className={`p-5 rounded-xl border flex items-center justify-between gap-4 ${
                        isCompleted ? "border-[#1E3A2F]/30 bg-[#F0F4F2]" : "border-[#E5E7EB] bg-[#FAFAFA]"
                      }`}
                    >
                      <div className="flex items-center gap-4">
                        <div
                          className={`w-11 h-11 rounded-xl flex items-center justify-center border ${
                            isCompleted
                              ? "bg-[#1E3A2F] border-[#1E3A2F] text-white"
                              : "bg-[#FFFFFF] border-[#E5E7EB] text-[#52525B]"
                          }`}
                        >
                          {isCompleted ? <Trophy size={18} /> : <Award size={18} />}
                        </div>
                        <div>
                          <h3 className="text-sm font-semibold text-[#111827]">{ach.name}</h3>
                          <p className="text-xs text-[#52525B]">{ach.description}</p>
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="text-xs text-[#52525B]">Reward:</div>
                        <div className="text-xs text-[#B8890D] font-semibold">{ach.unlockName}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
