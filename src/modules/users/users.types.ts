export type AppUser = {
  id: string;
  name: string;
  email: string | null;
  image: string | null;
  is_admin: boolean;
  joined_at: string | null;
  last_seen_at: string;
};

/** What the admin sees for one person. */
export type UserPlan =
  | { kind: "admin" }
  | { kind: "lifetime" }
  | { kind: "year"; until: string }
  | { kind: "expired"; until: string }
  | { kind: "free" };

/** How much one person has paid, by currency (most people have just one; paise/cents, not major units). */
export type PaidByCurrency = Partial<Record<"INR" | "USD", number>>;

export type AdminUserRow = AppUser & { plan: UserPlan; paid: PaidByCurrency };

export type AdminPayment = {
  userId: string;
  name: string;
  email: string | null;
  plan: string;
  amountPaise: number;
  currency: string;
  paidAt: string | null;
};

export type UsersOverview = {
  totalUsers: number;
  admins: number;
  premiumUsers: number;
  freeUsers: number;
  expiredUsers: number;
  /** Revenue by currency: amounts never get summed across currencies. */
  revenue: PaidByCurrency;
  users: AdminUserRow[];
  payments: AdminPayment[];
  /** How many of the people in the table are shown (the list is capped). */
  shown: number;
};
