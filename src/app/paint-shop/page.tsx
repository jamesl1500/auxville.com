import type { Metadata } from "next";
import { Suspense } from "react";
import { Loading } from "@/components/loading";
import { PaintShop } from "@/components/paint-shop";
import { requireViewer } from "@/lib/data";
import { parseTheme } from "@/lib/theme";

export const metadata: Metadata = { title: "Paint Shop" };

export default function PaintShopPage() {
  return (
    <Suspense fallback={<Loading />}>
      <PaintShopContent />
    </Suspense>
  );
}

async function PaintShopContent() {
  const viewer = await requireViewer();
  return (
    <div className="shell space-y-4">
      <h1 className="font-bubble text-3xl">Paint Shop</h1>
      <PaintShop
        saved={parseTheme(viewer.theme)}
        person={{
          username: viewer.username,
          display_name: viewer.display_name,
          avatar_path: viewer.avatar_path,
          headline: viewer.headline || "Your headline goes here",
          about: viewer.about || "What you write about yourself shows up here.",
        }}
      />
    </div>
  );
}
