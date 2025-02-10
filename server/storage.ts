import { User, InsertUser, Meditation, UserActivity } from "@shared/schema";
import createMemoryStore from "memorystore";
import session from "express-session";

const MemoryStore = createMemoryStore(session);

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

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private meditations: Map<number, Meditation>;
  private userActivity: Map<number, UserActivity>;
  public sessionStore: session.Store;
  currentId: number;

  constructor() {
    this.users = new Map();
    this.meditations = new Map();
    this.userActivity = new Map();
    this.currentId = 1;
    this.sessionStore = new MemoryStore({
      checkPeriod: 86400000,
    });

    // Seed meditations
    const sampleMeditations: Meditation[] = [
      {
        id: 1,
        title: "Morning Mindfulness",
        description: "Start your day with clarity and purpose",
        category: "Mindfulness",
        duration: 600,
        audioUrl: "https://example.com/morning-mindfulness.mp3"
      },
      {
        id: 2,
        title: "Couple's Connection",
        description: "Strengthen your bond through shared meditation",
        category: "Couples Therapy",
        duration: 900,
        audioUrl: "https://example.com/couples-connection.mp3"
      },
      // Add more sample meditations as needed
    ];

    sampleMeditations.forEach(m => this.meditations.set(m.id, m));
  }

  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.currentId++;
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async getMeditations(): Promise<Meditation[]> {
    return Array.from(this.meditations.values());
  }

  async getMeditationsByCategory(category: string): Promise<Meditation[]> {
    return Array.from(this.meditations.values()).filter(
      m => m.category === category
    );
  }

  async trackUserActivity(userId: number, meditationId: number): Promise<void> {
    const activityId = this.currentId++;
    const activity: UserActivity = {
      id: activityId,
      userId,
      meditationId,
      completedAt: new Date(),
    };
    this.userActivity.set(activityId, activity);
  }

  async getUserActivity(userId: number): Promise<UserActivity[]> {
    return Array.from(this.userActivity.values()).filter(
      a => a.userId === userId
    );
  }
}

export const storage = new MemStorage();
