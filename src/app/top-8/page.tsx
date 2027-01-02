import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Loading } from "@/components/loading";
import { TopEight } from "@/components/top-eight";
import { getFriends, getTopFriends, requireViewer } from "@/lib/data";

export const metadata: Metadata = { title: "My Top 8" };

export default function TopEightPage() {
  return (
    <Suspense fallback={<Loading />}>
      <TopEightContent />
    </Suspense>
  );
}

async function TopEightContent() {
  const viewer = await requireViewer();
  const [friends, top] = await Promise.all([getFriends(viewer.id), getTopFriends(viewer.id)]);
  return (
    <div className="shell max-w-3xl space-y-4">
      <h1 className="font-bubble text-3xl">My Top 8</h1>
      {friends.length ? (
        <TopEight
          friends={friends}
          initial={top.map((person) => person.id)}
          username={viewer.username}
        />
      ) : (
        <div className="box box-body">
          <p>
            You need friends to rank first.{" "}
            <Link href="/neighbors" className="link">
              Find neighbors to add
            </Link>
          </p>
        </div>
      )}
    </div>
  );
}
