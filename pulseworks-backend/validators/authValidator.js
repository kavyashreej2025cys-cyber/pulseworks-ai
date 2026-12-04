const { z } = require("zod");

const registerSchema = z
    .object({
        name: z.string()
            .trim()
            .min(3, "Name must contain at least 3 characters"),

        email: z.string()
            .trim()
            .email("Enter a valid email address"),

        password: z.string()
            .min(8, "Password must contain at least 8 characters")
            .regex(/[A-Z]/, "At least one uppercase letter required")
            .regex(/[a-z]/, "At least one lowercase letter required")
            .regex(/[0-9]/, "At least one number required"),

        confirmPassword: z.string()
            .min(1, "Please confirm your password")
    })
    .refine(
        (data) => data.password === data.confirmPassword,
        {
            message: "Passwords do not match",
            path: ["confirmPassword"]
        }
    );

const loginSchema = z.object({
    email: z.string()
        .trim()
        .email("Enter a valid email address"),

    password: z.string()
        .min(1, "Password is required")
});

module.exports = {
    registerSchema,
    loginSchema
};