import type { Metadata } from "next";
import { HappyTailsView } from "./HappyTailsView";

export const metadata: Metadata = {
  title: "Happy Tails",
  description: "Real stories shared after completed adoptions on PawHome.",
};

/** /happy-tails: published adoption stories, public. */
export default function HappyTailsPage() {
  return <HappyTailsView />;
}
