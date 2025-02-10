import { User, InsertUser, Meditation, UserActivity } from "@shared/schema";
import session from "express-session";
import { db, eq, count, sql } from "./db";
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
  // Admin methods
  getAllUsers(): Promise<User[]>;
  getMeditationStats(): Promise<any>;
  createMeditation(meditation: Omit<Meditation, 'id' | 'createdAt' | 'updatedAt'>): Promise<Meditation>;
  updateMeditation(id: number, meditation: Partial<Omit<Meditation, 'id' | 'createdAt'>>): Promise<Meditation | null>;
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

  // Admin methods
  async getAllUsers(): Promise<User[]> {
    return db.select().from(users);
  }

  async getMeditationStats() {
    const stats = await db.select({
      meditationId: userActivity.meditationId,
      title: meditations.title,
      plays: count(userActivity.id),
    })
    .from(userActivity)
    .leftJoin(meditations, eq(userActivity.meditationId, meditations.id))
    .groupBy(userActivity.meditationId, meditations.title);

    return stats;
  }

  async createMeditation(meditation: Omit<Meditation, 'id' | 'createdAt' | 'updatedAt'>): Promise<Meditation> {
    const [created] = await db.insert(meditations)
      .values({
        ...meditation,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();
    return created;
  }

  async updateMeditation(id: number, meditation: Partial<Omit<Meditation, 'id' | 'createdAt'>>): Promise<Meditation | null> {
    const [updated] = await db.update(meditations)
      .set({
        ...meditation,
        updatedAt: new Date(),
      })
      .where(eq(meditations.id, id))
      .returning();
    return updated || null;
  }
}

export const storage = new DatabaseStorage();