
import "dotenv/config";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { randomBytes } from "node:crypto";
import { OAuth2Client } from "google-auth-library";
import { userRepository } from "../repositories/user.repository.js";

const JWT_SECRET = process.env.JWT_SECRET;
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;

if (!JWT_SECRET) {
  throw new Error("JWT_SECRET is missing in .env");
}

const googleClient = new OAuth2Client();

// Generate JWT token
const generateToken = (userId: string) => {
  return jwt.sign(
    { userId },
    JWT_SECRET!,
    { expiresIn: "1d" }
  );
};

export const authService = {

  // ==============================
  // NORMAL USER SIGNUP
  // ==============================
  async signup(data: {
    name: string;
    email: string;
    password: string;
  }) {
    const existingUser = await userRepository.findByEmail(data.email);

    if (existingUser) {
      throw new Error("Email is already registered");
    }

    const hashedPassword = await bcrypt.hash(data.password, 10);

    const user = await userRepository.createUser({
      name: data.name,
      email: data.email,
      password: hashedPassword,
    });

    const token = generateToken(user.id);

    return { user, token };
  },

  // ==============================
  // NORMAL USER LOGIN
  // ==============================
  async login(data: {
    email: string;
    password: string;
  }) {
    const user = await userRepository.findByEmail(data.email);

    if (!user) {
      throw new Error("Invalid email or password");
    }

    const isPasswordValid = await bcrypt.compare(
      data.password,
      user.password
    );

    if (!isPasswordValid) {
      throw new Error("Invalid email or password");
    }

    const token = generateToken(user.id);

    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        createdAt: user.createdAt,
      },
      token,
    };
  },

  // ==============================
  // GOOGLE LOGIN / SIGNUP
  // ==============================
  async googleAccessTokenLogin(accessToken: string) {

    if (!GOOGLE_CLIENT_ID) {
      throw new Error("Google authentication is not configured");
    }

    // Step 1: Verify the Google access token
    let tokenInfo;

    try {
      tokenInfo = await googleClient.getTokenInfo(accessToken);
    } catch {
      throw new Error("Invalid Google access token");
    }

    // Verify that the token belongs to this application
    if (
      tokenInfo.aud !== GOOGLE_CLIENT_ID ||
      tokenInfo.expiry_date <= Date.now()
    ) {
      throw new Error("Invalid Google access token");
    }

    // Step 2: Get Google user profile
    let profileResponse;

    try {
      profileResponse = await fetch(
        "https://openidconnect.googleapis.com/v1/userinfo",
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }
      );
    } catch {
      throw new Error("Unable to retrieve Google profile");
    }

    if (!profileResponse.ok) {
      throw new Error("Unable to retrieve Google profile");
    }

    const profile = (await profileResponse.json()) as {
      sub?: string;
      name?: string;
      email?: string;
      email_verified?: boolean;
    };

    // Step 3: Validate Google profile
    if (
      !profile.sub ||
      !profile.email ||
      profile.email_verified !== true
    ) {
      throw new Error("Google email is not verified");
    }

    const googleId = profile.sub;
    const email = profile.email.trim().toLowerCase();

    // Step 4: Check existing Google account
    let user = await userRepository.findByGoogleId(googleId);

    if (!user) {

      // Step 5: Check whether email already exists
      const existingUser = await userRepository.findByEmail(email);

      if (existingUser) {

        // Prevent linking a different Google account
        if (
          existingUser.googleId &&
          existingUser.googleId !== googleId
        ) {
          throw new Error(
            "This email is linked to another Google account"
          );
        }

        // Link Google account to existing user
        user = await userRepository.linkGoogleAccount(
          existingUser.id,
          googleId
        );

      } else {

        // Step 6: Create a new Google user
        const randomPassword = randomBytes(32).toString("hex");

        const hashedPassword = await bcrypt.hash(
          randomPassword,
          10
        );

        user = await userRepository.createGoogleUser({
          name:
            profile.name?.trim() ||
            email.split("@")[0] ||
            "Sweety User",
          email,
          password: hashedPassword,
          googleId,
        });
      }
    }

    // Step 7: Generate our application's JWT
    const token = generateToken(user.id);

    return {
      user,
      token,
    };
  },
};
