import { User, InsertUser, InsertMeditation, Meditation, UserActivity, activityStatusEnum } from "@shared/schema";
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
  trackUserActivity(userId: number, meditationId: number, status: typeof activityStatusEnum.enumValues[number]): Promise<void>;
  getUserActivity(userId: number): Promise<UserActivity[]>;
  sessionStore: session.Store;
  // Admin methods
  getAllUsers(): Promise<User[]>;
  getMeditationStats(): Promise<any>;
  getMeditationStatsByCategory(): Promise<{ category: string; plays: number }[]>;
  getUniqueUsersCount(): Promise<number>;
  getDailyMeditationActivity(days: number): Promise<{ date: string; views: number; starts: number; completes: number }[]>;
  deleteMeditation(id: number): Promise<boolean>;
  createMeditation(meditation: InsertMeditation): Promise<Meditation>;
  updateMeditation(id: number, data: Partial<InsertMeditation>): Promise<Meditation | undefined>;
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

  async trackUserActivity(userId: number, meditationId: number, status: typeof activityStatusEnum.enumValues[number]): Promise<void> {
    await db.insert(userActivity).values({
      userId,
      meditationId,
      status,
      timestamp: new Date(),
    });
  }

  async getUserActivity(userId: number): Promise<UserActivity[]> {
    return db.select()
      .from(userActivity)
      .where(eq(userActivity.userId, userId));
  }

  async getAllUsers(): Promise<User[]> {
    return db.select().from(users);
  }

  async getMeditationStats() {
    const stats = await db.select({
      meditationId: meditations.id,
      title: meditations.title,
      views: sql<number>`COALESCE(COUNT(CASE WHEN ${userActivity.status} = 'view' THEN 1 END), 0)`,
      starts: sql<number>`COALESCE(COUNT(CASE WHEN ${userActivity.status} = 'start' THEN 1 END), 0)`,
      completes: sql<number>`COALESCE(COUNT(CASE WHEN ${userActivity.status} = 'complete' THEN 1 END), 0)`,
    })
    .from(meditations)
    .leftJoin(userActivity, eq(meditations.id, userActivity.meditationId))
    .groupBy(meditations.id, meditations.title)
    .orderBy(meditations.id);

    return stats;
  }

  async getMeditationStatsByCategory() {
    const stats = await db.select({
      category: meditations.category,
      plays: sql<number>`COALESCE(COUNT(CASE WHEN ${userActivity.status} IN ('start', 'complete') THEN 1 END), 0)`,
    })
    .from(meditations)
    .leftJoin(userActivity, eq(meditations.id, userActivity.meditationId))
    .groupBy(meditations.category)
    .orderBy(meditations.category);

    return stats;
  }

  async getUniqueUsersCount(): Promise<number> {
    const result = await db.select({
      count: sql<number>`COUNT(DISTINCT ${userActivity.userId})`,
    })
    .from(userActivity);

    return result[0]?.count || 0;
  }

  async getDailyMeditationActivity(days: number) {
    const result = await db.select({
      date: sql<string>`DATE(${userActivity.timestamp})`,
      views: sql<number>`COALESCE(COUNT(CASE WHEN ${userActivity.status} = 'view' THEN 1 END), 0)`,
      starts: sql<number>`COALESCE(COUNT(CASE WHEN ${userActivity.status} = 'start' THEN 1 END), 0)`,
      completes: sql<number>`COALESCE(COUNT(CASE WHEN ${userActivity.status} = 'complete' THEN 1 END), 0)`,
    })
    .from(userActivity)
    .where(sql`${userActivity.timestamp} >= NOW() - INTERVAL '${days} days'`)
    .groupBy(sql`DATE(${userActivity.timestamp})`)
    .orderBy(sql`DATE(${userActivity.timestamp})`);

    return result;
  }

  async deleteMeditation(id: number): Promise<boolean> {
    const [deleted] = await db.delete(meditations)
      .where(eq(meditations.id, id))
      .returning();
    return !!deleted;
  }

  async createMeditation(meditation: InsertMeditation): Promise<Meditation> {
    const [created] = await db.insert(meditations).values(meditation).returning();
    return created;
  }

  async updateMeditation(id: number, data: Partial<InsertMeditation>): Promise<Meditation | undefined> {
    const [updated] = await db.update(meditations)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(meditations.id, id))
      .returning();
    return updated;
  }
}

export const storage = new DatabaseStorage();