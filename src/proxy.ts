import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { isPremiumLesson } from "@/modules/learn/learn.premium";

// Only "signed in" is checked here (optimistic). Admin role is verified
// server-side in AuthService.guardAdminPage / requireAdmin. /profile needs a signed-in person.
const isProtected = createRouteMatcher(["/admin(.*)", "/profile(.*)"]);

// /learn/<track>/<python|javascript|sql>/<lesson>
const LESSON_PATH = /^\/learn\/([^/]+)\/(python|javascript|sql)\/([^/]+)\/?$/;

export default clerkMiddleware(async (auth, req) => {
  if (isProtected(req)) await auth.protect();

  // Free lessons are built ahead of time. Premium ones are served per request by /premium,
  // which checks the viewer on the server. The address in the browser stays the same.
  const lesson = LESSON_PATH.exec(req.nextUrl.pathname);
  if (lesson && isPremiumLesson(lesson[1], lesson[3])) {
    const url = req.nextUrl.clone();
    url.pathname = `/premium/${lesson[1]}/${lesson[2]}/${lesson[3]}`;
    return NextResponse.rewrite(url);
  }
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
