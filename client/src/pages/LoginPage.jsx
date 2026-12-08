import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff, ArrowRight } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { getApiErrorMessage } from "../api/client";
import Button from "../components/ui/Button";
import toast from "react-hot-toast";

export default function LoginPage() {
  const { login, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [demoHint, setDemoHint] = useState("");

  useEffect(() => {
    if (isAuthenticated && user) {
      navigate(user.role === "admin" ? "/admin/dashboard" : "/intern/dashboard", {
        replace: true,
      });
    }
  }, [isAuthenticated, user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      toast.error("Please enter both email and password");
      return;
    }

    setSubmitting(true);
    try {
      const loggedInUser = await login(email.trim(), password);
      toast.success(`Signed in as ${loggedInUser.name}`);
      navigate(
        loggedInUser.role === "admin" ? "/admin/dashboard" : "/intern/dashboard",
        { replace: true }
      );
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Invalid credentials"));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoAdmin = () => {
    const demoEmail = import.meta.env.VITE_DEMO_ADMIN_EMAIL || "admin@qubenixai.com";
    const demoPass = import.meta.env.VITE_DEMO_ADMIN_PASSWORD || "";
    setEmail(demoEmail);
    setPassword(demoPass);
    setDemoHint(
      demoPass
        ? "Admin access — full cohort, task assignment & submission review."
        : "Admin email filled — enter the admin password configured for this deployment."
    );
  };

  const fillDemoIntern = () => {
    const demoEmail = import.meta.env.VITE_DEMO_INTERN_EMAIL || "intern@qubenixai.com";
    const demoPass = import.meta.env.VITE_DEMO_INTERN_PASSWORD || "";
    setEmail(demoEmail);
    setPassword(demoPass);
    setDemoHint(
      demoPass
        ? "Intern access — assigned tasks, work submissions & personal profile."
        : "Intern email filled — enter the intern password configured for this deployment."
    );
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-[400px] space-y-6 animate-slide-up">
        {/* Monochrome Qubenix AI Mark */}
        <div className="flex flex-col items-center text-center">
          <div className="h-10 w-10 rounded-lg bg-[#18181B] text-white flex items-center justify-center shadow-xs mb-3">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <rect
                x="4"
                y="4"
                width="16"
                height="16"
                rx="4"
                stroke="currentColor"
                strokeWidth="2"
              />
              <path
                d="M14 14L19 19"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <circle cx="12" cy="12" r="2.2" fill="currentColor" />
            </svg>
          </div>
          <h1 className="text-lg font-semibold text-[#09090B] tracking-tight">
            Qubenix AI
          </h1>
          <p className="text-xs text-[#71717A] mt-0.5">Intern Operations</p>
        </div>

        {/* Single-Column Login Card */}
        <div className="qubenix-card p-6 sm:p-7">
          <div className="mb-5">
            <h2 className="text-base font-semibold text-[#09090B]">Sign in</h2>
            <p className="text-xs text-[#71717A] mt-0.5">
              Enter your Qubenix AI credentials to access your workspace.
            </p>
          </div>

          <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#09090B] mb-1.5">
                Email
              </label>
              <input
                type="email"
                name="qubenix_email"
                autoComplete="off"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@qubenixai.com"
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E4E4E7] bg-white text-[#09090B] placeholder:text-[#71717A]/70 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#09090B] mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  name="qubenix_passphrase"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-3 pr-9 py-2 text-sm rounded-lg border border-[#E4E4E7] bg-white text-[#09090B] placeholder:text-[#71717A]/70 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#71717A] hover:text-[#09090B] cursor-pointer"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <Button type="submit" loading={submitting} className="w-full py-2.5">
              Continue
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </form>

          {/* Subtle Divider + Evaluator Access */}
          <div className="relative my-5">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#E4E4E7]" />
            </div>
            <div className="relative flex justify-center text-[11px]">
              <span className="bg-white px-2.5 text-[#71717A]">
                Quick Evaluator Access
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <Button variant="secondary" size="sm" onClick={fillDemoAdmin}>
              Admin Demo
            </Button>
            <Button variant="secondary" size="sm" onClick={fillDemoIntern}>
              Intern Demo
            </Button>
          </div>

          {demoHint && (
            <p className="text-[11px] text-[#52525B] bg-zinc-50 border border-[#E4E4E7] rounded-md px-2.5 py-1.5 mt-3 text-center">
              {demoHint}
            </p>
          )}
        </div>

        <p className="text-[11px] text-[#71717A] text-center">
          Qubenix AI Pvt. Ltd. · Automate. Integrate. Elevate.
        </p>
      </div>
    </div>
  );
}
