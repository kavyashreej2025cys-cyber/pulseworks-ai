
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

import {
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
} from "lucide-react";

// Registration validation schema
const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Full name is required")
      .min(3, "Name must contain at least 3 characters"),

    email: z
      .string()
      .trim()
      .min(1, "Email address is required")
      .email("Please enter a valid email address"),

    password: z
      .string()
      .min(1, "Password is required")
      .min(8, "Password must contain at least 8 characters")
      .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
      .regex(/[a-z]/, "Password must contain at least one lowercase letter")
      .regex(/[0-9]/, "Password must contain at least one number"),

    confirmPassword: z
      .string()
      .min(1, "Please confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

function Register() {
  const navigate = useNavigate();
  const [serverError, setServerError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    mode: "onBlur",
  });

  const handleRegister = async (data) => {
    setServerError("");
    setSuccessMessage("");
    try {
      const response = await fetch("http://localhost:5000/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name: data.name,
          email: data.email,
          password: data.password,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Registration failed");
      setSuccessMessage("Account created successfully. Please sign in with an admin account to access workspace management.");
      setTimeout(() => navigate("/login"), 1800);
    } catch (error) {
      setServerError(error.message || "Unable to connect to the backend.");
    }
  };

  return (
    <div className="min-h-screen bg-[#EBEBD8] flex items-center justify-center p-6">

      <div className="bg-white rounded-2xl shadow-xl overflow-hidden flex flex-col md:flex-row max-w-5xl w-full">

        {/* LEFT IMAGE SECTION */}
        <div className="md:w-1/2 relative min-h-[300px] md:min-h-[700px]">

          <img
            src="https://images.unsplash.com/photo-1497366754035-f200968a6e72"
            alt="Modern team workspace"
            className="absolute inset-0 w-full h-full object-cover"
          />

          <div className="absolute inset-0 bg-[#455230]/75 flex flex-col justify-end p-10">

            <h1 className="text-4xl font-bold text-white mb-4">
              Start Something
              <br />
              Great Together.
            </h1>

            <p className="text-[#EBEBD8] leading-relaxed">
              Create your account and bring your projects,
              people and ideas together in one smart workspace.
            </p>

            <p className="text-[#EBEBD8] text-sm mt-8">
              PulseWorks AI – Your workspace, reimagined.
            </p>

          </div>
        </div>

        {/* RIGHT REGISTER FORM */}
        <div className="md:w-1/2 p-8 md:p-12 flex flex-col justify-center">

          <h2 className="text-3xl font-bold text-[#455230] mb-2">
            Create Account
          </h2>

          <p className="text-gray-600 mb-8">
            Join PulseWorks AI and get started.
          </p>

          {serverError && <p role="alert" className="mb-4 text-sm text-red-600">{serverError}</p>}
          {successMessage && <p role="status" className="mb-4 text-sm text-[#637545]">{successMessage}</p>}

          <form
            onSubmit={handleSubmit(handleRegister)}
            noValidate
          >

            {/* FULL NAME */}
            <div className="mb-5">

              <label className="block text-[#455230] font-medium mb-2">
                Full Name
              </label>

              <div className="flex items-center border border-[#9BA685] rounded-lg px-4 py-3 focus-within:border-[#637545]">

                <User size={19} className="text-[#637545]" />

                <input
                  type="text"
                  placeholder="Enter your full name"
                  {...register("name")}
                  className="w-full ml-3 outline-none text-[#455230]"
                />

              </div>

              {errors.name && (
                <p className="text-red-600 text-sm mt-1">
                  {errors.name.message}
                </p>
              )}

            </div>

            {/* EMAIL */}
            <div className="mb-5">

              <label className="block text-[#455230] font-medium mb-2">
                Email Address
              </label>

              <div className="flex items-center border border-[#9BA685] rounded-lg px-4 py-3 focus-within:border-[#637545]">

                <Mail size={19} className="text-[#637545]" />

                <input
                  type="email"
                  placeholder="Enter your email"
                  {...register("email")}
                  className="w-full ml-3 outline-none text-[#455230]"
                />

              </div>

              {errors.email && (
                <p className="text-red-600 text-sm mt-1">
                  {errors.email.message}
                </p>
              )}

            </div>

            {/* PASSWORD */}
            <div className="mb-5">

              <label className="block text-[#455230] font-medium mb-2">
                Password
              </label>

              <div className="flex items-center border border-[#9BA685] rounded-lg px-4 py-3 focus-within:border-[#637545]">

                <Lock size={19} className="text-[#637545]" />

                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Create a password"
                  {...register("password")}
                  className="w-full ml-3 outline-none text-[#455230]"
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

            {/* CONFIRM PASSWORD */}
            <div className="mb-6">

              <label className="block text-[#455230] font-medium mb-2">
                Confirm Password
              </label>

              <div className="flex items-center border border-[#9BA685] rounded-lg px-4 py-3 focus-within:border-[#637545]">

                <Lock size={19} className="text-[#637545]" />

                <input
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Confirm your password"
                  {...register("confirmPassword")}
                  className="w-full ml-3 outline-none text-[#455230]"
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowConfirmPassword(!showConfirmPassword)
                  }
                  className="text-[#637545]"
                >
                  {showConfirmPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>

              </div>

              {errors.confirmPassword && (
                <p className="text-red-600 text-sm mt-1">
                  {errors.confirmPassword.message}
                </p>
              )}

            </div>

            {/* REGISTER BUTTON */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-[#637545] text-white py-3 rounded-lg font-semibold hover:bg-[#455230] transition duration-300 disabled:opacity-60"
            >
              Create Account
            </button>

          </form>

          {/* LOGIN LINK */}
          <p className="text-center text-gray-600 mt-7">
            Already have an account?{" "}
            <Link
              to="/login"
              className="text-[#637545] font-semibold hover:text-[#455230]"
            >
              Login
            </Link>
          </p>

          <Link
            to="/"
            className="text-center text-sm text-[#637545] mt-5 hover:underline"
          >
            ← Back to Home
          </Link>

        </div>
      </div>
    </div>
  );
}

export default Register;
