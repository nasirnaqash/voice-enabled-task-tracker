import { pgTable, uuid, varchar, text, timestamp, integer, index } from 'drizzle-orm/pg-core';

export const tasks = pgTable('tasks', {
  id: uuid('id').primaryKey().defaultRandom(),
  title: varchar('title', { length: 500 }).notNull(),
  description: text('description'),
  status: varchar('status', { length: 20 }).notNull().default('todo'),
  priority: varchar('priority', { length: 20 }).notNull().default('medium'),
  dueDate: timestamp('due_date'),
  position: integer('position').notNull(),
  createdVia: varchar('created_via', { length: 20 }).notNull().default('manual'),
  originalVoiceInput: text('original_voice_input'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
}, (table) => [
  index('idx_tasks_status').on(table.status),
  index('idx_tasks_priority').on(table.priority),
  index('idx_tasks_due_date').on(table.dueDate),
  index('idx_tasks_position').on(table.status, table.position),
]);

export type TaskRecord = typeof tasks.$inferSelect;
export type NewTaskRecord = typeof tasks.$inferInsert;
