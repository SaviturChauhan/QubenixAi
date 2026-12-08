import { useEffect, useState } from "react";
import { UserCircle, Lock, Save, KeyRound } from "lucide-react";
import AppShell from "../../components/layout/AppShell";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import { useAuth } from "../../context/AuthContext";
import apiClient, { getApiErrorMessage } from "../../api/client";
import { formatDate } from "../../utils/formatters";
import toast from "react-hot-toast";

export default function InternProfilePage() {
  const { user, setUser } = useAuth();
  const profile = user?.internProfile || {};

  const [phone, setPhone] = useState("");
  const [githubUsername, setGithubUsername] = useState("");
  const [skillsText, setSkillsText] = useState("");
  const [bio, setBio] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    setPhone(profile.phone || "");
    setGithubUsername(profile.githubUsername || "");
    setSkillsText((profile.skills || []).join(", "));
    setBio(profile.bio || "");
  }, [profile]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const { data } = await apiClient.patch("/auth/profile", {
        phone: phone.trim(),
        githubUsername: githubUsername.trim(),
        skills: skillsText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        bio: bio.trim(),
      });
      if (data.data?.user) {
        setUser(data.data.user);
      }
      toast.success("Profile updated");
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Failed to update profile"));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast.error("New password must be at least 8 characters");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("New passwords do not match");
      return;
    }

    setSavingPassword(true);
    try {
      await apiClient.patch("/auth/password", {
        currentPassword,
        newPassword,
      });
      toast.success("Password updated successfully");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Failed to update password"));
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <AppShell
      title="Profile & Security"
      subtitle="Manage your cohort profile details and account password"
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 animate-fade-in">
        {/* Profile Details */}
        <div className="qubenix-card p-5 space-y-5">
          <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#E4E4E7]">
            <div className="flex items-center gap-2.5">
              <UserCircle className="h-5 w-5 text-[#52525B]" />
              <div>
                <h2 className="text-sm font-semibold text-[#09090B]">{user?.name}</h2>
                <p className="text-xs text-[#71717A]">{user?.email}</p>
              </div>
            </div>
            {profile.status && <Badge dot>{profile.status}</Badge>}
          </div>

          <div className="grid grid-cols-2 gap-3 p-3 rounded-lg bg-zinc-50 border border-[#E4E4E7] text-xs">
            <div>
              <span className="text-[#71717A] block">Department</span>
              <span className="font-medium text-[#09090B]">
                {profile.department || "—"}
              </span>
            </div>
            <div>
              <span className="text-[#71717A] block">Joining Date</span>
              <span className="font-medium text-[#09090B] tabular-nums">
                {formatDate(profile.joiningDate)}
              </span>
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#09090B] mb-1">
                Phone Number
              </label>
              <input
                type="text"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-lg border border-[#E4E4E7] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#09090B] mb-1">
                GitHub Username
              </label>
              <input
                type="text"
                value={githubUsername}
                onChange={(e) => setGithubUsername(e.target.value)}
                placeholder="e.g. devansh-kulkarni"
                className="w-full rounded-lg border border-[#E4E4E7] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#09090B] mb-1">
                Skills (comma-separated)
              </label>
              <input
                type="text"
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                placeholder="React, Node.js, MongoDB"
                className="w-full rounded-lg border border-[#E4E4E7] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#09090B] mb-1">
                Bio
              </label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full rounded-lg border border-[#E4E4E7] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
              />
            </div>

            <div className="flex justify-end">
              <Button type="submit" loading={savingProfile}>
                <Save className="h-3.5 w-3.5" />
                Save Profile
              </Button>
            </div>
          </form>
        </div>

        {/* Security / Change Password */}
        <div className="qubenix-card p-5 space-y-5 h-fit">
          <div className="flex items-center gap-2.5 pb-4 border-b border-[#E4E4E7]">
            <Lock className="h-5 w-5 text-[#52525B]" />
            <div>
              <h2 className="text-sm font-semibold text-[#09090B]">Change Password</h2>
              <p className="text-xs text-[#71717A]">
                Update your account passphrase (minimum 8 characters)
              </p>
            </div>
          </div>

          <form onSubmit={handleChangePassword} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#09090B] mb-1">
                Current Password
              </label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full rounded-lg border border-[#E4E4E7] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#09090B] mb-1">
                New Password
              </label>
              <input
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-lg border border-[#E4E4E7] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#09090B] mb-1">
                Confirm New Password
              </label>
              <input
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full rounded-lg border border-[#E4E4E7] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
              />
            </div>

            <div className="flex justify-end">
              <Button type="submit" loading={savingPassword}>
                <KeyRound className="h-3.5 w-3.5" />
                Update Password
              </Button>
            </div>
          </form>
        </div>
      </div>
    </AppShell>
  );
}
