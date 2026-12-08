import { BaseRepository } from "@/modules/core/base.repository";

export class WaitlistRepository extends BaseRepository {
  /** Signing up twice is not an error: the first row is kept. */
  async add(email: string, source: string): Promise<void> {
    this.unwrapMaybe(
      await this.db.from("waitlist").upsert({ email, source }, { onConflict: "email", ignoreDuplicates: true }),
    );
  }
}
