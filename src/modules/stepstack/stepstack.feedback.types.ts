/** Reasons offered on /stepstack/uninstall. The key is stored, the text is shown. */
export const UNINSTALL_REASONS = {
  not_useful: "I did not need it",
  confusing: "It was hard to use",
  missing: "Something I need is missing",
  broken: "Something did not work",
  price: "Too much needs Premium",
  other_tool: "I use another tool",
  other: "Something else",
} as const;

export interface UninstallFeedback {
  id: string;
  reason: string;
  comment: string;
  extension_version: string | null;
  created_at: string;
}
