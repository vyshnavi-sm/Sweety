
import { prisma } from "../config/database.js";

const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  createdAt: true,
};

export const userRepository = {
  async findByEmail(email: string) {
    return prisma.user.findUnique({
      where: { email },
    });
  },

  async findByGoogleId(googleId: string) {
    return prisma.user.findUnique({
      where: { googleId },
      select: publicUserSelect,
    });
  },

  async createUser(data: {
    name: string;
    email: string;
    password: string;
  }) {
    return prisma.user.create({
      data,
      select: publicUserSelect,
    });
  },

  async createGoogleUser(data: {
    name: string;
    email: string;
    password: string;
    googleId: string;
  }) {
    return prisma.user.create({
      data,
      select: publicUserSelect,
    });
  },

  async linkGoogleAccount(userId: string, googleId: string) {
    return prisma.user.update({
      where: { id: userId },
      data: { googleId },
      select: publicUserSelect,
    });
  },
};
