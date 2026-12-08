import { redirect } from "next/navigation";

// /learn/ml/python has no page of its own: the track page lists the lessons.
export default async function VariantPage({ params }: PageProps<"/learn/[track]/[variant]">) {
  const { track } = await params;
  redirect(`/learn/${track}`);
}
