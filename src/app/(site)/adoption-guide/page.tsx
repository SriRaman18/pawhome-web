import type { Metadata } from "next";
import { AdoptionGuideView } from "./AdoptionGuideView";

export const metadata: Metadata = {
  title: "Adoption guide",
  description: "How adoption works on PawHome: five steps from finding a cat to sharing a Happy Tails story.",
};

/** /adoption-guide: static, public. */
export default function AdoptionGuidePage() {
  return <AdoptionGuideView />;
}
