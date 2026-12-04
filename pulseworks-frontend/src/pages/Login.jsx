
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Mail, Lock } from "lucide-react";

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email address is required")
    .email("Please enter a valid email address"),

  password: z
    .string()
    .min(1, "Password is required")
    .min(8, "Password must contain at least 8 characters"),
});

function Login() {
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState("");
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    mode: "onBlur",
  });

  const handleLogin = async (data) => {
    setServerError("");

    try {
      const response = await fetch(
        "http://localhost:5000/api/auth/login",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify(data),
        }
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(result.message || "Login failed");
      }

      // The backend should return the logged-in user.
      // The authentication token is stored in an HttpOnly cookie,
      // so we do not save it in localStorage.
      if (result.user?.role !== "admin") {
        // If your backend has a logout route, clear the cookie
        // when a non-admin account attempts to access this dashboard.
        await fetch("http://localhost:5000/api/auth/logout", {
          method: "POST",
          credentials: "include",
        }).catch(() => {});

        throw new Error(
          "This workspace dashboard is currently available to admin accounts only."
        );
      }

      navigate("/dashboard");
    } catch (error) {
      setServerError(
        error.message || "Unable to connect to the backend."
      );
    }
  };

  return (
    <div className="min-h-screen flex bg-[#EBEBD8]">
      {/* Left Side - Image */}
      <div className="hidden md:flex md:w-1/2 relative">
        <img
          src="https://images.unsplash.com/photo-1521737711867-e3b97375f902"
          alt="Team collaboration"
          className="w-full h-screen object-cover"
        />

        <div className="absolute inset-0 bg-[#455230]/70 flex flex-col justify-end p-12 text-white">
          <h1 className="text-4xl font-bold mb-4">
            Welcome to PulseWorks AI
          </h1>

          <p className="text-lg text-gray-200">
            Bring your projects, teams and ideas together
            in one secure workspace.
          </p>
        </div>
      </div>

      {/* Right Side - Login Form */}
      <div className="w-full md:w-1/2 flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <Link
            to="/"
            className="text-[#637545] font-semibold text-sm hover:text-[#455230]"
          >
            ← Back to Home
          </Link>

          <div className="mt-10 mb-8">
            <h2 className="text-3xl font-bold text-[#455230]">
              Welcome Back!
            </h2>

            <p className="text-gray-600 mt-2">
              Login to continue to your workspace.
            </p>
          </div>

          {serverError && (
            <p
              role="alert"
              className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600"
            >
              {serverError}
            </p>
          )}

          <form
            onSubmit={handleSubmit(handleLogin)}
            className="space-y-5"
            noValidate
          >
            {/* Email */}
            <div>
              <label className="block text-[#455230] font-medium mb-2">
                Email Address
              </label>

              <div className="flex items-center border border-[#9BA685] rounded-lg px-3 bg-white">
                <Mail size={19} className="text-[#637545]" />

                <input
                  type="email"
                  placeholder="Enter your email"
                  {...register("email")}
                  className="w-full p-3 outline-none bg-transparent"
                />
              </div>

              {errors.email && (
                <p className="text-red-600 text-sm mt-1">
                  {errors.email.message}
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <label className="block text-[#455230] font-medium mb-2">
                Password
              </label>

              <div className="flex items-center border border-[#9BA685] rounded-lg px-3 bg-white">
                <Lock size={19} className="text-[#637545]" />

                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  {...register("password")}
                  className="w-full p-3 outline-none bg-transparent"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-[#637545]"
                >
                  {showPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>
              </div>

              {errors.password && (
                <p className="text-red-600 text-sm mt-1">
                  {errors.password.message}
                </p>
              )}
            </div>

            {/* Login Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-[#637545] text-white py-3 rounded-lg font-semibold hover:bg-[#455230] transition duration-300 disabled:opacity-60"
            >
              {isSubmitting ? "Logging in..." : "Login"}
            </button>
          </form>

          {/* Register Link */}
          <p className="text-center text-gray-600 mt-6">
            Don't have an account?{" "}
            <Link
              to="/register"
              className="text-[#637545] font-semibold hover:underline"
            >
              Register
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Login;
