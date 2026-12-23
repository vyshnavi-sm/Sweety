
import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useGoogleLogin } from "@react-oauth/google";
import axios from "axios";
import Swal from "sweetalert2";
import {
  HeartPulse,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  Heart,
} from "lucide-react";
import api from "../services/api";

const Login = () => {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const showLoginSuccess = async () => {
    await Swal.fire({
      icon: "success",
      title: "Welcome Back!",
      text: "You have successfully signed in to Sweety.",
      confirmButtonText: "Go to Dashboard",
      confirmButtonColor: "#493023",
      background: "#FFFCF8",
      color: "#493023",
      iconColor: "#87634B",
      buttonsStyling: true,
      customClass: {
        popup: "rounded-2xl",
        title: "font-serif",
        confirmButton: "rounded-lg px-5 py-2",
      },
    });

    navigate("/dashboard", { replace: true });
  };

  const googleLogin = useGoogleLogin({
    scope: "openid profile email",

    onSuccess: async (tokenResponse) => {
      setError("");

      try {
        setLoading(true);

        const response = await api.post("/auth/google", {
          accessToken: tokenResponse.access_token,
        });

        localStorage.setItem("token", response.data.data.token);

        await showLoginSuccess();
      } catch (err: unknown) {
        if (axios.isAxiosError(err)) {
          setError(err.response?.data?.message || "Google sign-in failed.");
        } else {
          setError("Something went wrong with Google sign-in.");
        }
      } finally {
        setLoading(false);
      }
    },

    onError: () => {
      setError("Google sign-in was unsuccessful.");
    },
  });

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
    setError("");
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    const email = form.email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (!form.password) {
      setError("Please enter your password.");
      return;
    }

    try {
      setLoading(true);

      const response = await api.post("/auth/login", {
        email,
        password: form.password,
      });

      localStorage.setItem("token", response.data.data.token);

      await showLoginSuccess();
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.message || "Invalid email or password."
        );
      } else {
        setError("Something went wrong. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const fieldStyle =
    "flex h-[43px] items-center rounded-lg border border-[#E5D6C7] bg-[#FBF7F2] px-3 transition focus-within:border-[#87634B]";

  const inputStyle =
    "w-full min-w-0 bg-transparent px-3 text-[12px] text-[#493023] outline-none placeholder:text-[10px] placeholder:text-[#A69585]";

  return (
    <main className="min-h-screen bg-[#FBF7F1] lg:h-screen lg:overflow-hidden">
      <div className="grid min-h-screen w-full lg:h-full lg:min-h-0 lg:grid-cols-2">

        {/* LEFT SIDE: IMAGE AND EDITABLE BRANDING */}
        <section className="relative h-[360px] overflow-hidden sm:h-[420px] lg:h-full lg:min-h-0">
          <img
            src="/images/image.png"
            alt="Sweety wellness still life with flowers and glucose meter"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />

          <div className="absolute inset-0 bg-gradient-to-r from-transparent to-[#F8EADB]/10" />

          <div className="absolute left-[37%] right-[5%] top-[12%] flex flex-col items-center text-center text-[#493023]">
            <div className="flex items-center gap-2">
              <HeartPulse size={35} strokeWidth={1.4} />
              <h1 className="font-serif text-[36px] tracking-tight sm:text-[48px]">
                Sweety
              </h1>
            </div>

            <p className="mt-2 text-[9px] font-medium uppercase tracking-[0.22em] text-[#72543F] sm:text-[10px]">
              Your Personal Health Companion
            </p>

            <div className="mt-6 flex w-full max-w-[230px] items-center gap-3">
              <span className="h-px flex-1 bg-[#9B775A]/60" />
              <Heart size={12} />
              <span className="h-px flex-1 bg-[#9B775A]/60" />
            </div>

            <div className="mt-8 sm:mt-12">
              <h2 className="font-serif text-[21px] italic leading-snug sm:text-[27px]">
                Track. Understand. Care.
              </h2>

              <p className="mx-auto mt-4 max-w-[230px] text-[11px] leading-6 text-[#705744] sm:text-[12px]">
                Thoughtful glucose tracking for a healthier everyday.
              </p>
            </div>

            <div className="mt-9 sm:mt-12">
              <span className="mx-auto block h-px w-12 bg-[#9B775A]/70" />
              <p className="mt-4 font-serif text-[15px] italic text-[#76563F] sm:text-[17px]">
                Small steps. Meaningful progress.
              </p>
            </div>

            <p className="mt-7 text-[8px] uppercase tracking-[0.22em] text-[#856B56]">
              Made with care, for your wellbeing
            </p>
          </div>
        </section>

        {/* RIGHT SIDE: LOGIN FORM */}
        <section className="flex items-center justify-center bg-[#FFFCF8] px-5 py-8 sm:px-10 lg:h-full lg:overflow-y-auto lg:px-12 lg:py-4">
          <div className="w-full max-w-[420px]">

            <div className="mb-5 text-center">
              <div className="mx-auto mb-1 flex h-10 w-10 items-center justify-center rounded-full bg-[#493023] text-white">
                <HeartPulse size={21} />
              </div>

              <h2 className="font-serif text-[31px] text-[#493023]">
                Sweety
              </h2>

              <p className="mt-1 text-[8px] uppercase tracking-[0.27em] text-[#987D67]">
                Your Personal Health Companion
              </p>
            </div>

            <div className="mb-6 text-center">
              <p className="mb-1 text-[9px] font-medium uppercase tracking-[0.22em] text-[#99765D]">
                Welcome back
              </p>

              <h3 className="font-serif text-[27px] text-[#493023]">
                Sign in to Sweety
              </h3>

              <p className="mt-2 text-[11px] text-[#88796D]">
                Continue your journey towards better health.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">

              {/* EMAIL */}
              <div>
                <label className="mb-1 block text-[11px] font-medium text-[#493023]">
                  Email address
                </label>

                <div className={fieldStyle}>
                  <Mail size={16} className="shrink-0 text-[#87634B]" />

                  <input
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="Enter your email"
                    autoComplete="email"
                    required
                    className={inputStyle}
                  />
                </div>
              </div>

              {/* PASSWORD */}
              <div>
                <label className="mb-1 block text-[11px] font-medium text-[#493023]">
                  Password
                </label>

                <div className={fieldStyle}>
                  <LockKeyhole size={16} className="shrink-0 text-[#87634B]" />

                  <input
                    name="password"
                    type={showPassword ? "text" : "password"}
                    value={form.password}
                    onChange={handleChange}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    required
                    className={inputStyle}
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label="Toggle password visibility"
                    className="shrink-0 text-[#87634B]"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-md border border-red-100 bg-red-50 px-3 py-2 text-[11px] text-red-700"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="group flex h-[43px] w-full items-center justify-center gap-2 rounded-lg bg-[#493023] text-[11px] font-medium text-white transition hover:bg-[#654632] disabled:opacity-60"
              >
                {loading ? "Signing in..." : "Sign in"}
                {!loading && (
                  <ArrowRight
                    size={15}
                    className="transition group-hover:translate-x-1"
                  />
                )}
              </button>
            </form>

            {/* GOOGLE: TEXT AND SYMBOL ONLY */}
            <div className="my-4 flex items-center gap-3">
              <span className="h-px flex-1 bg-[#E5D6C7]" />
              <span className="text-[9px] text-[#9A8675]">OR</span>
              <span className="h-px flex-1 bg-[#E5D6C7]" />
            </div>

            <button
              type="button"
              onClick={() => googleLogin()}
              disabled={loading}
              className="mx-auto flex items-center justify-center gap-2 bg-transparent px-2 py-2 text-[11px] font-medium text-[#493023] transition hover:text-[#79543D] disabled:opacity-50"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 48 48"
                className="h-[17px] w-[17px]"
                aria-hidden="true"
              >
                <path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11c-.5 2.5-1.9 4.6-4.1 6v5h6.6c3.9-3.6 6.1-8.8 6.1-14.7z" />
                <path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.6-5c-1.8 1.2-4.1 2-6.9 2-5.3 0-9.8-3.6-11.4-8.4H5.8v5.2C9.2 39.5 16 44 24 44z" />
                <path fill="#FBBC05" d="M12.6 27.7c-.4-1.2-.7-2.4-.7-3.7s.2-2.5.7-3.7v-5.2H5.8C4.3 17.9 3.5 20.9 3.5 24s.8 6.1 2.3 8.9l6.8-5.2z" />
                <path fill="#EA4335" d="M24 9.5c3 0 5.7 1 7.8 3.1l5.8-5.8C34.1 3.5 29.5 1.5 24 1.5 16 1.5 9.2 6 5.8 13.1l6.8 5.2C14.2 13.1 18.7 9.5 24 9.5z" />
              </svg>
              Continue with Google
            </button>

            <p className="mt-6 text-center text-[11px] text-[#79695D]">
              Don't have an account?{" "}
              <Link
                to="/signup"
                className="font-semibold text-[#493023] underline underline-offset-2"
              >
                Create account
              </Link>
            </p>

            <p className="mt-5 flex items-center justify-center gap-1.5 text-[9px] text-[#927D6C]">
              <ShieldCheck size={13} />
              Your health information is secure with us.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
};

export default Login;
