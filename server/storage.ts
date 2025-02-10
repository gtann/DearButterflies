import { User, InsertUser, Meditation, UserActivity } from "@shared/schema";
import session from "express-session";
import { db, eq, count, sql } from "./db";
import { users, meditations, userActivity } from "@shared/schema";
import connectPg from "connect-pg-simple";
import type { ActivityStatus } from "@shared/schema";

const PostgresSessionStore = connectPg(session);

export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getMeditations(): Promise<Meditation[]>;
  getMeditationsByCategory(category: string): Promise<Meditation[]>;
  trackUserActivity(userId: number, meditationId: number, status: ActivityStatus): Promise<void>;
  getUserActivity(userId: number): Promise<UserActivity[]>;
  sessionStore: session.Store;
  // Admin methods
  getAllUsers(): Promise<User[]>;
  getMeditationStats(): Promise<any>;
  getMeditationStatsByCategory(): Promise<{ category: string; plays: number }[]>;
  getUniqueUsersCount(): Promise<number>;
  getDailyMeditationActivity(days: number): Promise<{ date: string; views: number; starts: number; completes: number }[]>;
  deleteMeditation(id: number): Promise<boolean>;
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

  async trackUserActivity(userId: number, meditationId: number, status: ActivityStatus): Promise<void> {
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
      meditationId: userActivity.meditationId,
      title: meditations.title,
      views: sql<number>`count(case when ${userActivity.status} = 'view' then 1 end)`,
      starts: sql<number>`count(case when ${userActivity.status} = 'start' then 1 end)`,
      completes: sql<number>`count(case when ${userActivity.status} = 'complete' then 1 end)`,
    })
    .from(userActivity)
    .leftJoin(meditations, eq(userActivity.meditationId, meditations.id))
    .groupBy(userActivity.meditationId, meditations.title)
    .orderBy(sql`count(${userActivity.id}) desc`);

    return stats;
  }

  async getMeditationStatsByCategory() {
    const stats = await db.select({
      category: meditations.category,
      views: sql<number>`count(case when ${userActivity.status} = 'view' then 1 end)`,
      starts: sql<number>`count(case when ${userActivity.status} = 'start' then 1 end)`,
      completes: sql<number>`count(case when ${userActivity.status} = 'complete' then 1 end)`,
    })
    .from(userActivity)
    .leftJoin(meditations, eq(userActivity.meditationId, meditations.id))
    .groupBy(meditations.category);

    return stats;
  }

  async getUniqueUsersCount(): Promise<number> {
    const result = await db.select({
      count: sql<number>`count(distinct ${userActivity.userId})`,
    })
    .from(userActivity);

    return result[0]?.count || 0;
  }

  async getDailyMeditationActivity(days: number) {
    const result = await db.select({
      date: sql<string>`date(${userActivity.timestamp})`,
      views: sql<number>`count(case when ${userActivity.status} = 'view' then 1 end)`,
      starts: sql<number>`count(case when ${userActivity.status} = 'start' then 1 end)`,
      completes: sql<number>`count(case when ${userActivity.status} = 'complete' then 1 end)`,
    })
    .from(userActivity)
    .where(sql`${userActivity.timestamp} >= now() - interval '${days} days'`)
    .groupBy(sql`date(${userActivity.timestamp})`)
    .orderBy(sql`date(${userActivity.timestamp})`);

    return result;
  }

  async deleteMeditation(id: number): Promise<boolean> {
    const [deleted] = await db.delete(meditations)
      .where(eq(meditations.id, id))
      .returning();
    return !!deleted;
  }
}

export const storage = new DatabaseStorage();