import { SignUp } from "@clerk/nextjs";

export default function SignUpPage() {
  return (
    <div className="dot-grid grid min-h-[70vh] place-items-center px-4 py-16">
      <SignUp />
    </div>
  );
}
