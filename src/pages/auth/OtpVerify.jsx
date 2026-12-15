import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/store/authStore";
import { authService } from "@/services/authService";

export default function OtpVerify() {
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const refs = useRef([]);
  const nav = useNavigate();
  const login = useAuth((s) => s.login);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const pendingEmail = sessionStorage.getItem("pending_email");

  const update = (i, v) => {
    if (!/^\d?$/.test(v)) return;
    const next = [...otp];
    next[i] = v;
    setOtp(next);
    if (v && i < 5) refs.current[i + 1]?.focus();
  };

  const handleKeyDown = (i, e) => {
    if (e.key === "Backspace" && !otp[i] && i > 0) {
      refs.current[i - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    const next = Array.from({ length: 6 }, (_, idx) => pasted[idx] || "");
    setOtp(next);
    const focusIdx = Math.min(pasted.length, 5);
    refs.current[focusIdx]?.focus();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const code = otp.join("");
    if (code.length < 6) {
      toast.error("Enter all 6 digits");
      return;
    }
    const email = sessionStorage.getItem("pending_email");
    if (!email) {
      toast.error("Session expired. Please register again.");
      nav("/register");
      return;
    }
    setSubmitting(true);
    try {
      const res = await authService.verifyOtp(email, code);
      login(res.user, res.role, res.access_token);
      sessionStorage.removeItem("pending_email");
      toast.success("Email verified!");
      nav("/complete-profile");
    } catch (err) {
      const msg = err.response?.data?.detail || "Invalid verification code. Please check your email or spam folder.";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    const email = sessionStorage.getItem("pending_email");
    if (!email) {
      toast.error("Session expired. Please register again.");
      nav("/register");
      return;
    }
    setResending(true);
    try {
      await authService.resendOtp(email);
      toast.success("OTP sent to your mail ID. Please check your inbox or spam folder.");
    } catch (err) {
      const msg = err.response?.data?.detail || "Failed to resend OTP. Please try again.";
      toast.error(msg);
    } finally {
      setResending(false);
    }
  };

  return (
    <div>
      <h1 className="font-display text-3xl">Verify your email</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        OTP sent to your mail ID{pendingEmail ? ` (${pendingEmail})` : ""} or check your spam folder.
      </p>
      <form onSubmit={handleSubmit} className="mt-8 space-y-6">
        <div className="flex justify-between gap-2" onPaste={handlePaste}>
          {otp.map((v, i) => (
            <input
              key={i}
              ref={(el) => (refs.current[i] = el)}
              value={v}
              onChange={(e) => update(i, e.target.value)}
              onKeyDown={(e) => handleKeyDown(i, e)}
              maxLength={1}
              inputMode="numeric"
              className="h-14 w-full max-w-[52px] rounded-lg border border-border bg-surface text-center text-xl font-semibold shadow-2xs focus:outline-none focus:ring-2 focus:ring-ring"
            />
          ))}
        </div>
        <Button className="w-full" disabled={submitting}>{submitting ? "Verifying…" : "Verify & continue"}</Button>
        <p className="text-center text-sm text-muted-foreground">
          Didn't receive?{" "}
          <button
            type="button"
            onClick={handleResend}
            disabled={resending}
            className="font-medium text-[var(--primary)] hover:underline disabled:opacity-50"
          >
            {resending ? "Sending…" : "Resend OTP"}
          </button>
        </p>
      </form>
    </div>
  );
}
