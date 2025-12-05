import { Request, Response, NextFunction } from 'express';
import { eq, and, gte, lte, or, ilike, asc, desc, sql } from 'drizzle-orm';
import { db, schema } from '../db/index.js';
import { AppError } from '../middleware/errorHandler.js';
import { parseVoiceInput } from '../services/taskParser.js';
import type {
  CreateTaskInput,
  UpdateTaskInput,
  UpdateTaskPositionInput,
  TaskFilters,
  TaskStatus,
  TaskPriority,
} from '../types/index.js';
import { z } from 'zod';

const createTaskSchema = z.object({
  title: z.string().min(1).max(500),
  description: z.string().optional(),
  status: z.enum(['todo', 'in_progress', 'done']).optional(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional(),
  dueDate: z.string().nullable().optional(),
  createdVia: z.enum(['manual', 'voice']).optional(),
  originalVoiceInput: z.string().optional(),
});

const updateTaskSchema = z.object({
  title: z.string().min(1).max(500).optional(),
  description: z.string().optional(),
  status: z.enum(['todo', 'in_progress', 'done']).optional(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional(),
  dueDate: z.string().nullable().optional(),
});

const updatePositionSchema = z.object({
  status: z.enum(['todo', 'in_progress', 'done']),
  position: z.number().int().min(0),
});

const parseVoiceSchema = z.object({
  transcript: z.string().min(1),
});

export async function getAllTasks(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const filters: TaskFilters = {
      status: req.query.status as TaskStatus | undefined,
      priority: req.query.priority as TaskPriority | undefined,
      dueBefore: req.query.due_before as string | undefined,
      dueAfter: req.query.due_after as string | undefined,
      search: req.query.search as string | undefined,
    };

    const conditions = [];

    if (filters.status) {
      conditions.push(eq(schema.tasks.status, filters.status));
    }

    if (filters.priority) {
      conditions.push(eq(schema.tasks.priority, filters.priority));
    }

    if (filters.dueBefore) {
      conditions.push(lte(schema.tasks.dueDate, new Date(filters.dueBefore)));
    }

    if (filters.dueAfter) {
      conditions.push(gte(schema.tasks.dueDate, new Date(filters.dueAfter)));
    }

    if (filters.search) {
      const searchTerm = `%${filters.search}%`;
      conditions.push(
        or(
          ilike(schema.tasks.title, searchTerm),
          ilike(schema.tasks.description, searchTerm)
        )
      );
    }

    const query = conditions.length > 0
      ? db.select().from(schema.tasks).where(and(...conditions))
      : db.select().from(schema.tasks);

    const tasks = await query.orderBy(
      asc(schema.tasks.status),
      asc(schema.tasks.position)
    );

    res.json(tasks);
  } catch (error) {
    next(error);
  }
}

export async function getTaskById(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;

    const [task] = await db
      .select()
      .from(schema.tasks)
      .where(eq(schema.tasks.id, id));

    if (!task) {
      throw new AppError(404, 'Task not found');
    }

    res.json(task);
  } catch (error) {
    next(error);
  }
}

export async function createTask(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const validatedData = createTaskSchema.parse(req.body) as CreateTaskInput;

    // Get the max position for the target status
    const status = validatedData.status || 'todo';
    const [maxResult] = await db
      .select({ maxPos: sql<number>`COALESCE(MAX(position), -1)` })
      .from(schema.tasks)
      .where(eq(schema.tasks.status, status));

    const position = (maxResult?.maxPos ?? -1) + 1;

    const [newTask] = await db
      .insert(schema.tasks)
      .values({
        title: validatedData.title,
        description: validatedData.description || null,
        status: status,
        priority: validatedData.priority || 'medium',
        dueDate: validatedData.dueDate ? new Date(validatedData.dueDate) : null,
        position,
        createdVia: validatedData.createdVia || 'manual',
        originalVoiceInput: validatedData.originalVoiceInput || null,
      })
      .returning();

    res.status(201).json(newTask);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: 'Validation error', details: error.errors });
      return;
    }
    next(error);
  }
}

export async function updateTask(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;
    const validatedData = updateTaskSchema.parse(req.body) as UpdateTaskInput;

    // Check if task exists
    const [existingTask] = await db
      .select()
      .from(schema.tasks)
      .where(eq(schema.tasks.id, id));

    if (!existingTask) {
      throw new AppError(404, 'Task not found');
    }

    const updateData: Record<string, unknown> = {
      updatedAt: new Date(),
    };

    if (validatedData.title !== undefined) {
      updateData.title = validatedData.title;
    }
    if (validatedData.description !== undefined) {
      updateData.description = validatedData.description;
    }
    if (validatedData.status !== undefined) {
      updateData.status = validatedData.status;
    }
    if (validatedData.priority !== undefined) {
      updateData.priority = validatedData.priority;
    }
    if (validatedData.dueDate !== undefined) {
      updateData.dueDate = validatedData.dueDate ? new Date(validatedData.dueDate) : null;
    }

    const [updatedTask] = await db
      .update(schema.tasks)
      .set(updateData)
      .where(eq(schema.tasks.id, id))
      .returning();

    res.json(updatedTask);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: 'Validation error', details: error.errors });
      return;
    }
    next(error);
  }
}

export async function updateTaskPosition(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;
    const validatedData = updatePositionSchema.parse(req.body) as UpdateTaskPositionInput;

    // Check if task exists
    const [existingTask] = await db
      .select()
      .from(schema.tasks)
      .where(eq(schema.tasks.id, id));

    if (!existingTask) {
      throw new AppError(404, 'Task not found');
    }

    const oldStatus = existingTask.status;
    const oldPosition = existingTask.position;
    const newStatus = validatedData.status;
    const newPosition = validatedData.position;

    // If moving within the same column
    if (oldStatus === newStatus) {
      if (oldPosition < newPosition) {
        // Moving down: decrement positions between old and new
        await db
          .update(schema.tasks)
          .set({ position: sql`position - 1` })
          .where(
            and(
              eq(schema.tasks.status, oldStatus),
              sql`position > ${oldPosition}`,
              sql`position <= ${newPosition}`
            )
          );
      } else if (oldPosition > newPosition) {
        // Moving up: increment positions between new and old
        await db
          .update(schema.tasks)
          .set({ position: sql`position + 1` })
          .where(
            and(
              eq(schema.tasks.status, oldStatus),
              sql`position >= ${newPosition}`,
              sql`position < ${oldPosition}`
            )
          );
      }
    } else {
      // Moving to a different column
      // Decrement positions in old column
      await db
        .update(schema.tasks)
        .set({ position: sql`position - 1` })
        .where(
          and(
            eq(schema.tasks.status, oldStatus),
            sql`position > ${oldPosition}`
          )
        );

      // Increment positions in new column
      await db
        .update(schema.tasks)
        .set({ position: sql`position + 1` })
        .where(
          and(
            eq(schema.tasks.status, newStatus),
            sql`position >= ${newPosition}`
          )
        );
    }

    // Update the task's position and status
    const [updatedTask] = await db
      .update(schema.tasks)
      .set({
        status: newStatus,
        position: newPosition,
        updatedAt: new Date(),
      })
      .where(eq(schema.tasks.id, id))
      .returning();

    res.json(updatedTask);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: 'Validation error', details: error.errors });
      return;
    }
    next(error);
  }
}

export async function deleteTask(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;

    // Check if task exists and get its position
    const [existingTask] = await db
      .select()
      .from(schema.tasks)
      .where(eq(schema.tasks.id, id));

    if (!existingTask) {
      throw new AppError(404, 'Task not found');
    }

    // Delete the task
    await db.delete(schema.tasks).where(eq(schema.tasks.id, id));

    // Update positions of tasks below the deleted one
    await db
      .update(schema.tasks)
      .set({ position: sql`position - 1` })
      .where(
        and(
          eq(schema.tasks.status, existingTask.status),
          sql`position > ${existingTask.position}`
        )
      );

    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

export async function parseVoice(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const validatedData = parseVoiceSchema.parse(req.body);
    const parsedResult = parseVoiceInput(validatedData.transcript);

    res.json(parsedResult);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: 'Validation error', details: error.errors });
      return;
    }
    next(error);
  }
}
