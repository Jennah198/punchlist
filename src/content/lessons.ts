import { data, shape } from "./lessons-data";
import { running, screen, testing } from "./lessons-ship";
import { security, strange } from "./lessons-safe";
import type { Lesson } from "./types";

export const LESSONS: Lesson[] = [...security, ...strange, ...data, ...shape, ...testing, ...running, ...screen];
export const lessonBySlug = (slug: string) => LESSONS.find((l) => l.slug === slug);
