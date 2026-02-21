import { pgTable, text, serial, integer, timestamp, boolean, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  isAdmin: boolean("is_admin").notNull().default(false),
});

export const meditations = pgTable("meditations", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  category: text("category").notNull(),
  duration: integer("duration").notNull(),
  audioUrl: text("audio_url").notNull(),
  imageUrl: text("image_url"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const activityStatusEnum = pgEnum('activity_status', ['view', 'start', 'complete']);

export const userActivity = pgTable("user_activity", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  meditationId: integer("meditation_id").notNull(),
  status: activityStatusEnum("status").notNull(),
  timestamp: timestamp("timestamp").notNull().defaultNow(),
});

export const insertUserSchema = createInsertSchema(users);
export const insertMeditationSchema = createInsertSchema(meditations);
export const insertUserActivitySchema = createInsertSchema(userActivity);

export type InsertUser = z.infer<typeof insertUserSchema>;
export type InsertMeditation = z.infer<typeof insertMeditationSchema>;
export type User = typeof users.$inferSelect;
export type Meditation = typeof meditations.$inferSelect;
export type UserActivity = typeof userActivity.$inferSelect;