import { shareImage, SHARE_IMAGE_SIZE } from "@/lib/share-image";

export const alt = "Free hands-on lessons in AI, machine learning and DSA";
export const size = SHARE_IMAGE_SIZE;
export const contentType = "image/png";

export default function Image() {
  return shareImage({
    eyebrow: "Learn by doing",
    title: "AI, machine learning and DSA",
    footer: "Free lessons. Run and edit code in the browser.",
  });
}
