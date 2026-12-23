
import type { Request, Response } from "express";
import { authService } from "../services/auth.service.js";
import {
  signupSchema,
  loginSchema,
  googleLoginSchema,
} from "../validators/auth.validator.js";

export const authController = {
  // USER SIGNUP
  async signup(req: Request, res: Response) {
    try {
      const validation = signupSchema.safeParse(req.body);

      if (!validation.success) {
        return res.status(400).json({
          success: false,
          message:
            validation.error.issues[0]?.message || "Invalid signup details",
        });
      }

      const result = await authService.signup(validation.data);

      return res.status(201).json({
        success: true,
        message: "Account created successfully",
        data: result,
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "";

      if (message === "Email is already registered") {
        return res.status(409).json({
          success: false,
          message,
        });
      }

      console.error("Signup error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to create account. Please try again.",
      });
    }
  },

  // USER LOGIN
  async login(req: Request, res: Response) {
    try {
      const validation = loginSchema.safeParse(req.body);

      if (!validation.success) {
        return res.status(400).json({
          success: false,
          message:
            validation.error.issues[0]?.message || "Invalid login details",
        });
      }

      const result = await authService.login(validation.data);

      return res.status(200).json({
        success: true,
        message: "Login successful",
        data: result,
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "";

      if (message === "Invalid email or password") {
        return res.status(401).json({
          success: false,
          message,
        });
      }

      console.error("Login error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to log in. Please try again.",
      });
    }
  },

  // GOOGLE LOGIN AND SIGNUP
  async googleLogin(req: Request, res: Response) {
    try {
      const validation = googleLoginSchema.safeParse(req.body);

      if (!validation.success) {
        return res.status(400).json({
          success: false,
          message: "A valid Google access token is required.",
        });
      }

      // Verify Google access token and retrieve the user's profile.
      const result = await authService.googleAccessTokenLogin(
        validation.data.accessToken
      );

      return res.status(200).json({
        success: true,
        message: "Google authentication successful",
        data: result,
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "";

      if (
        message === "Invalid Google access token" ||
        message === "Google email is not verified" ||
        message === "Unable to retrieve Google profile"
      ) {
        return res.status(401).json({
          success: false,
          message: "Google authentication failed. Please try again.",
        });
      }

      if (message === "This email is linked to another Google account") {
        return res.status(409).json({
          success: false,
          message,
        });
      }

      console.error("Google authentication error:", error);

      return res.status(500).json({
        success: false,
        message: "Google sign-in is currently unavailable.",
      });
    }
  },
};
