import { User, InsertUser, Meditation, UserActivity } from "@shared/schema";
import session from "express-session";
import { db } from "./db";
import { eq } from "drizzle-orm";
import { users, meditations, userActivity } from "@shared/schema";
import connectPg from "connect-pg-simple";

const PostgresSessionStore = connectPg(session);

export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getMeditations(): Promise<Meditation[]>;
  getMeditationsByCategory(category: string): Promise<Meditation[]>;
  trackUserActivity(userId: number, meditationId: number): Promise<void>;
  getUserActivity(userId: number): Promise<UserActivity[]>;
  sessionStore: session.Store;
}

export class DatabaseStorage implements IStorage {
  public sessionStore: session.Store;

  constructor() {
    if (!process.env.DATABASE_URL) {
      throw new Error("DATABASE_URL is required");
    }

    this.sessionStore = new PostgresSessionStore({
      conObject: {
        connectionString: process.env.DATABASE_URL,
      },
      createTableIfMissing: true,
    });
  }

  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async getMeditations(): Promise<Meditation[]> {
    return db.select().from(meditations);
  }

  async getMeditationsByCategory(category: string): Promise<Meditation[]> {
    return db.select().from(meditations).where(eq(meditations.category, category));
  }

  async trackUserActivity(userId: number, meditationId: number): Promise<void> {
    await db.insert(userActivity).values({
      userId,
      meditationId,
      completedAt: new Date(),
    });
  }

  async getUserActivity(userId: number): Promise<UserActivity[]> {
    return db.select()
      .from(userActivity)
      .where(eq(userActivity.userId, userId));
  }
}

export const storage = new DatabaseStorage();