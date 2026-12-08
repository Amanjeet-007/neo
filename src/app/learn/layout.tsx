import { ProgressSync } from "@/modules/learn/progress/progress-sync";

export default function LearnLayout({ children }: LayoutProps<"/learn">) {
  return (
    <>
      <ProgressSync />
      {children}
    </>
  );
}
