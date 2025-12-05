import * as chrono from 'chrono-node';
import type { ParsedVoiceInput, TaskPriority } from '../types/index.js';

const priorityPatterns: Record<TaskPriority, RegExp> = {
  urgent: /\b(urgent|asap|critical|immediately|right away|emergency)\b/i,
  high: /\b(high\s*priority|important|priority|high)\b/i,
  low: /\b(low\s*priority|when\s*(you|possible)|eventually|someday|low|not urgent)\b/i,
  medium: /(?!)/, // Never matches - medium is default
};

const fillerPhrases = [
  /^(create\s+a?\s*task\s*(to|for)?)\s*/i,
  /^(add\s+a?\s*task\s*(to|for)?)\s*/i,
  /^(remind\s+me\s+to)\s*/i,
  /^(i\s+need\s+to)\s*/i,
  /^(i\s+have\s+to)\s*/i,
  /^(i\s+should)\s*/i,
  /^(please)\s*/i,
  /^(can\s+you)\s*/i,
  /^(make\s+a?\s*task\s*(to|for)?)\s*/i,
  /^(set\s+a?\s*reminder\s*(to|for)?)\s*/i,
  /^(note\s*(to\s+self)?:?\s*)/i,
  /^(todo:?\s*)/i,
];

function detectPriority(text: string): TaskPriority {
  if (priorityPatterns.urgent.test(text)) return 'urgent';
  if (priorityPatterns.high.test(text)) return 'high';
  if (priorityPatterns.low.test(text)) return 'low';
  return 'medium';
}

function removePriorityKeywords(text: string): string {
  return text
    .replace(/\b(urgent|asap|critical|immediately|right away|emergency)\b/gi, '')
    .replace(/\b(high\s*priority|important|priority)\b/gi, '')
    .replace(/\b(low\s*priority|not urgent)\b/gi, '')
    .replace(/\b(it'?s?\s+(a\s+)?(high|low|medium|urgent))\b/gi, '')
    .replace(/\b(with\s+(high|low|medium|urgent)\s+priority)\b/gi, '');
}

function removeFillerPhrases(text: string): string {
  let result = text;
  for (const pattern of fillerPhrases) {
    result = result.replace(pattern, '');
  }
  return result;
}

function setDefaultTime(date: Date): Date {
  const result = new Date(date);
  // If time is midnight (00:00:00), set to 6:00 PM
  if (result.getHours() === 0 && result.getMinutes() === 0 && result.getSeconds() === 0) {
    // Check if the original parsing had a specific time
    result.setHours(18, 0, 0, 0);
  }
  return result;
}

function capitalizeFirst(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return trimmed;
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

function cleanupTitle(text: string): string {
  return text
    .replace(/\s+/g, ' ')  // Normalize whitespace
    .replace(/^[\s,.-]+/, '')  // Remove leading punctuation
    .replace(/[\s,.-]+$/, '')  // Remove trailing punctuation
    .trim();
}

export function parseVoiceInput(transcript: string): ParsedVoiceInput {
  const originalTranscript = transcript;
  let workingText = transcript;

  // Step 1: Detect priority
  const priority = detectPriority(workingText);

  // Step 2: Parse dates using chrono-node
  const parsedResults = chrono.parse(workingText, new Date(), { forwardDate: true });
  let dueDate: Date | null = null;

  if (parsedResults.length > 0) {
    const firstResult = parsedResults[0];
    dueDate = firstResult.start.date();

    // Check if time was explicitly specified
    const hasTime = firstResult.start.isCertain('hour');
    if (!hasTime) {
      dueDate = setDefaultTime(dueDate);
    }

    // Remove the date phrase from the text
    workingText = workingText.slice(0, firstResult.index) +
                  workingText.slice(firstResult.index + firstResult.text.length);
  }

  // Step 3: Remove priority keywords
  workingText = removePriorityKeywords(workingText);

  // Step 4: Remove filler phrases
  workingText = removeFillerPhrases(workingText);

  // Step 5: Clean up and capitalize
  let title = cleanupTitle(workingText);
  title = capitalizeFirst(title);

  // Fallback: if title is empty, use original transcript
  if (!title) {
    title = capitalizeFirst(cleanupTitle(originalTranscript));
  }

  return {
    title,
    description: null,
    priority,
    dueDate,
    status: 'todo',
    originalTranscript,
  };
}
