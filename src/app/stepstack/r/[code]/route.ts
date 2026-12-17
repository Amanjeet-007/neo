import { NextResponse } from "next/server";
import { publicEnv } from "@/config/env";

/**
 * The link people send: /stepstack/r/<code>. It remembers the invite code for 30 days (a cookie), then opens the
 * StepStack page. When the friend connects StepStack with Neo, the connect page redeems the code.
 */
export async function GET(req: Request, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  const res = NextResponse.redirect(new URL("/stepstack", req.url));
  const clean = code.trim().toUpperCase();
  if (/^[A-Z0-9]{8}$/.test(clean)) {
    res.cookies.set("ss_ref", clean, {
      httpOnly: true,
      sameSite: "lax",
      secure: publicEnv.isProduction,
      maxAge: 30 * 24 * 3600,
      path: "/",
    });
  }
  return res;
}
