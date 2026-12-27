import Link from "next/link";

export default function NotFound() {
  return (
    <div className="shell max-w-xl">
      <h1 className="font-bubble text-3xl">Nobody lives here</h1>
      <p className="my-4">That page doesn’t exist, or the neighbor moved out.</p>
      <Link href="/neighbors" className="btn">
        Find neighbors
      </Link>
    </div>
  );
}
