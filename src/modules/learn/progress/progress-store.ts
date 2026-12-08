"use client";

import { useSyncExternalStore } from "react";
import type { TaskLevel, VariantId } from "../learn.types";
import { progressKey } from "./progress-keys";
import {
  dayKey,
  EMPTY_PROGRESS,
  LIMITS,
  mergeProgress,
  parseProgress,
  type LearnProgress,
  type TaskProgress,
} from "./progress-model";

/**
 * Progress in this browser (localStorage). It is always what the UI reads,
 * so everything works instantly and for guests. When the learner is signed in,
 * <ProgressSync> copies it to their account and merges the account's copy back in.
 */

export type { LearnProgress, TaskProgress };

const KEY = "neo-learn";
const LEGACY_KEY = "neo-learn:v1";
/** Clerk user id the local copy belongs to; absent for a guest. */
const OWNER_KEY = "neo-learn:owner";

let cache: LearnProgress | null = null;
const listeners = new Set<() => void>();
const localChangeListeners = new Set<() => void>();

function read(): LearnProgress {
  try {
    const raw = localStorage.getItem(KEY) ?? localStorage.getItem(LEGACY_KEY);
    return (raw && parseProgress(JSON.parse(raw))) || EMPTY_PROGRESS;
  } catch {
    return EMPTY_PROGRESS;
  }
}

function snapshot(): LearnProgress {
  if (cache === null) cache = read();
  return cache;
}

function persist(next: LearnProgress) {
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
    localStorage.removeItem(LEGACY_KEY);
  } catch {
    // Storage full or blocked (private mode): progress lives for this tab only.
  }
  listeners.forEach((l) => l());
}

/** A change made by the learner in this tab. */
function write(update: (p: LearnProgress) => LearnProgress) {
  const prev = snapshot();
  const next = update(prev);
  if (next === prev) return;
  persist(next);
  localChangeListeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return;
    cache = read();
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Progress for rendering. Returns empty progress on the server and during hydration. */
export function useLearnProgress(): LearnProgress {
  return useSyncExternalStore(subscribe, snapshot, () => EMPTY_PROGRESS);
}

const noopSubscribe = () => () => {};

/** false during server render and hydration, true after. Use it before showing saved progress. */
export function useHydrated(): boolean {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}

const now = () => new Date().toISOString();
const bump = (activity: Record<string, number>) => {
  const today = dayKey();
  return { ...activity, [today]: (activity[today] ?? 0) + 1 };
};

export const learnProgress = {
  completeLesson(track: string, lesson: string) {
    const key = progressKey.lesson(track, lesson);
    write((p) =>
      p.lessons[key]?.done
        ? p
        : { ...p, lessons: { ...p.lessons, [key]: { done: true, at: now() } }, activity: bump(p.activity) },
    );
  },

  uncompleteLesson(track: string, lesson: string) {
    const key = progressKey.lesson(track, lesson);
    write((p) => (p.lessons[key]?.done ? { ...p, lessons: { ...p.lessons, [key]: { done: false, at: now() } } } : p));
  },

  visitLesson(track: string, variant: VariantId, lesson: string) {
    write((p) => {
      const pref = p.prefs[track];
      if (pref?.variant === variant && pref.lesson === lesson) return p;
      return { ...p, prefs: { ...p.prefs, [track]: { variant, lesson, at: now() } } };
    });
  },

  setVariant(track: string, variant: VariantId) {
    write((p) => {
      const pref = p.prefs[track];
      if (pref?.variant === variant) return p;
      return { ...p, prefs: { ...p.prefs, [track]: { ...pref, variant, at: now() } } };
    });
  },

  /** Saves the result of pressing Check on a task. */
  recordCheck(key: string, input: { level: TaskLevel; code: string; passed: boolean }) {
    write((p) => {
      const prev = p.tasks[key];
      const task: TaskProgress = {
        solved: (prev?.solved ?? false) || input.passed,
        attempts: (prev?.attempts ?? 0) + 1,
        sawSolution: prev?.sawSolution ?? false,
        level: input.level,
        code: input.code.slice(0, LIMITS.codeChars),
        at: now(),
      };
      return { ...p, tasks: { ...p.tasks, [key]: task }, activity: bump(p.activity) };
    });
  },

  markSolutionSeen(key: string, level: TaskLevel) {
    write((p) => {
      const prev = p.tasks[key];
      if (prev?.sawSolution || prev?.solved) return p;
      const task: TaskProgress = {
        solved: false,
        attempts: prev?.attempts ?? 0,
        sawSolution: true,
        level,
        code: prev?.code,
        at: now(),
      };
      return { ...p, tasks: { ...p.tasks, [key]: task } };
    });
  },

  saveQuiz(key: string, correct: number, total: number) {
    write((p) => {
      const best = p.quizzes[key];
      const quizzes =
        !best || correct > best.correct ? { ...p.quizzes, [key]: { correct, total, at: now() } } : p.quizzes;
      return { ...p, quizzes, activity: bump(p.activity) };
    });
  },
};

function setOwner(userId: string | null) {
  try {
    if (userId) localStorage.setItem(OWNER_KEY, userId);
    else localStorage.removeItem(OWNER_KEY);
  } catch {
    // ignore: storage blocked
  }
}

/** Used only by <ProgressSync>. */
export const progressSync = {
  snapshot,

  owner(): string | null {
    try {
      return localStorage.getItem(OWNER_KEY);
    } catch {
      return null;
    }
  },

  /** Runs after every change the learner makes (not after `absorb` or `clear`). */
  onLocalChange(listener: () => void) {
    localChangeListeners.add(listener);
    return () => {
      localChangeListeners.delete(listener);
    };
  },

  /**
   * Takes in the account's copy. It is merged with this browser's copy, so a change made
   * while the request was in flight is kept. A local copy that belonged to another account is replaced.
   */
  absorb(server: LearnProgress, userId: string) {
    const owner = progressSync.owner();
    const next = owner === null || owner === userId ? mergeProgress(snapshot(), server) : server;
    setOwner(userId);
    persist(next);
  },

  /** After sign-out: the local copy belongs to the account, so take it off this browser. */
  clear() {
    setOwner(null);
    persist(EMPTY_PROGRESS);
  },
};
