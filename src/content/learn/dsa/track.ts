import type { Track } from "@/modules/learn/learn.types";

export const dsaTrack: Track = {
  slug: "dsa",
  title: "DSA (Data Structures & Algorithms)",
  tagline: "Think like a problem solver, one picture at a time.",
  description:
    "A free DSA course: Big-O, arrays, hashing, two pointers, sliding window, prefix sums, searching, sorting, trees, heaps, graphs, greedy methods and dynamic programming. Every idea comes with a step-by-step animation you can play, pause and rewind, then auto-graded problems in Python or JavaScript.",
  category: "Computer science",
  level: "Beginner → Interview",
  status: "available",
  variants: ["python", "javascript"],
  outcomes: [
    "Say how fast your code is with Big-O, and make it faster",
    "Pick the right data structure for a problem",
    "Recognise common patterns: hashing, two pointers, binary search",
    "Solve interview-style problems step by step, out loud",
  ],
  modules: [
    {
      slug: "foundations",
      title: "Foundations",
      summary: "How to measure an algorithm before you write a faster one.",
      lessons: [
        {
          slug: "big-o",
          title: "How fast is my code? (Big-O)",
          summary: "Count the steps, watch how they grow, and name the growth.",
          minutes: 20,
          ready: true,
        },
        {
          slug: "how-to-solve",
          title: "How to attack a new question",
          summary: "A routine that turns a blank page into small steps.",
          minutes: 20,
          ready: true,
        },
      ],
    },
    {
      slug: "arrays-and-hashing",
      title: "Arrays and hashing",
      summary: "The two structures behind most problems, and the patterns built on them.",
      lessons: [
        {
          slug: "arrays",
          title: "Arrays",
          summary: "Index, scan, swap and reverse, and what each one costs.",
          minutes: 20,
          ready: true,
        },
        {
          slug: "hashing",
          title: "Hash maps and sets",
          summary: "Find anything in one step, and count things fast.",
          minutes: 25,
          ready: true,
        },
        {
          slug: "two-pointers",
          title: "Two pointers",
          summary: "Two indexes moving towards each other turn slow pair searches into one pass.",
          minutes: 25,
          ready: true,
        },
        {
          slug: "sliding-window",
          title: "Sliding window",
          summary: "Update a run of neighbours at its edges instead of starting again.",
          minutes: 25,
          ready: true,
        },
        {
          slug: "prefix-sums",
          title: "Prefix sums",
          summary: "Store running totals once, then any range sum is one subtraction.",
          minutes: 25,
          ready: true,
        },
        {
          slug: "kadane",
          title: "Maximum subarray (Kadane)",
          summary: "Find the best run of numbers in a single pass.",
          minutes: 25,
          ready: true,
        },
      ],
    },
    {
      slug: "searching-and-sorting",
      title: "Searching and sorting",
      summary: "Halve the problem every step.",
      lessons: [
        {
          slug: "binary-search",
          title: "Binary search",
          summary: "Find an item in a sorted list in a handful of steps.",
          minutes: 25,
          ready: true,
        },
        {
          slug: "simple-sorts",
          title: "Simple sorts",
          summary: "Bubble, selection and insertion sort, and why they are slow.",
          minutes: 25,
          ready: true,
        },
        {
          slug: "merge-sort",
          title: "Merge sort",
          summary: "Split, sort, merge: O(n log n).",
          minutes: 25,
          ready: true,
        },
      ],
    },
    {
      slug: "stacks-and-queues",
      title: "Stacks and queues",
      summary: "Last in first out, first in first out.",
      lessons: [
        {
          slug: "stacks",
          title: "Stacks",
          summary: "Undo buttons, brackets and the call stack.",
          minutes: 25,
          ready: true,
        },
        {
          slug: "queues",
          title: "Queues",
          summary: "Waiting lines, and processing things in order.",
          minutes: 25,
          ready: true,
        },
      ],
    },
    {
      slug: "linked-lists",
      title: "Linked lists",
      summary: "Chains of nodes, and pointer tricks.",
      lessons: [
        {
          slug: "linked-lists",
          title: "Linked lists",
          summary: "Nodes, next pointers, and reversing a list.",
          minutes: 30,
          ready: true,
        },
      ],
    },
    {
      slug: "recursion",
      title: "Recursion",
      summary: "Functions that call themselves.",
      lessons: [
        {
          slug: "recursion-basics",
          title: "Recursion basics",
          summary: "Base case, recursive case, and the call stack.",
          minutes: 25,
          ready: true,
        },
        {
          slug: "backtracking",
          title: "Backtracking",
          summary: "Try, undo, try again: permutations and subsets.",
          minutes: 25,
          ready: true,
        },
      ],
    },
    {
      slug: "trees",
      title: "Trees",
      summary: "Hierarchies: binary trees and binary search trees.",
      lessons: [
        {
          slug: "binary-trees",
          title: "Binary trees",
          summary: "Nodes with two children, and walking through them.",
          minutes: 25,
          ready: true,
        },
        {
          slug: "binary-search-trees",
          title: "Binary search trees",
          summary: "Sorted trees for fast lookups.",
          minutes: 25,
          ready: true,
        },
      ],
    },
    {
      slug: "heaps",
      title: "Heaps",
      summary: "Always take the smallest or largest next.",
      lessons: [
        {
          slug: "heaps",
          title: "Heaps and priority queues",
          summary: "A tree kept in a list that hands you the smallest first.",
          minutes: 30,
          ready: true,
        },
      ],
    },
    {
      slug: "graphs",
      title: "Graphs",
      summary: "Networks of things: maps, friends, links.",
      lessons: [
        {
          slug: "graph-basics",
          title: "Graph basics",
          summary: "Nodes, edges and how to store them.",
          minutes: 25,
          ready: true,
        },
        {
          slug: "bfs-and-dfs",
          title: "BFS and DFS",
          summary: "Two ways to explore a graph.",
          minutes: 25,
          ready: true,
        },
      ],
    },
    {
      slug: "greedy",
      title: "Greedy",
      summary: "Take the best choice now, when that is safe.",
      lessons: [
        {
          slug: "greedy",
          title: "Greedy choices",
          summary: "When the obvious choice is right, and how to catch it when it is not.",
          minutes: 25,
          ready: true,
        },
      ],
    },
    {
      slug: "dynamic-programming",
      title: "Dynamic programming",
      summary: "Remember answers to small problems to solve big ones.",
      lessons: [
        {
          slug: "memoization",
          title: "Memoization",
          summary: "Never solve the same sub-problem twice.",
          minutes: 25,
          ready: true,
        },
        {
          slug: "dp-tables",
          title: "DP tables",
          summary: "Build answers bottom-up in a table.",
          minutes: 25,
          ready: true,
        },
      ],
    },
    {
      slug: "solving-problems",
      title: "Solving problems",
      summary: "Choose the method yourself.",
      lessons: [
        {
          slug: "which-pattern",
          title: "Which pattern is this?",
          summary: "Read the clues in a question and pick a tool.",
          minutes: 15,
          ready: true,
        },
        {
          slug: "mixed-practice",
          title: "Mixed practice",
          summary: "Ten problems with the pattern hidden.",
          minutes: 90,
          ready: true,
        },
      ],
    },
  ],
};
