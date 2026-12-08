import "server-only";
import { z } from "zod";
import { AppError } from "@/lib/action-result";
import { getAdminClient } from "@/lib/supabase/admin";
import { WaitlistRepository } from "./waitlist.repository";

const emailSchema = z.string().trim().toLowerCase().pipe(z.email().max(254));
const sourceSchema = z.string().max(40).catch("learn");

export class WaitlistService {
  constructor(private readonly repo: WaitlistRepository) {}

  async join(email: unknown, source: unknown): Promise<void> {
    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) throw new AppError("Please enter a valid email address.");
    await this.repo.add(parsed.data, sourceSchema.parse(source));
  }
}

export const waitlistService = () => new WaitlistService(new WaitlistRepository(getAdminClient()));
