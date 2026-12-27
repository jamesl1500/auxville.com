import Link from "next/link";
import { logOut } from "@/app/actions/auth";
import { getRequests, getViewer } from "@/lib/data";
import { NavLink } from "./nav-link";

export async function Header() {
  const viewer = await getViewer();
  const requests = viewer ? (await getRequests(viewer.id)).length : 0;

  return (
    <header className="bg-royal text-white">
      <div className="mx-auto flex max-w-[66rem] flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2">
        <Link href={viewer ? "/home" : "/"} className="mr-auto font-bubble text-2xl">
          auxville
        </Link>
        {viewer ? (
          <>
            <nav
              aria-label="Main"
              className="order-last flex w-full gap-1 overflow-x-auto lg:order-none lg:w-auto"
            >
              <NavLink href="/home">Home</NavLink>
              <NavLink href={`/crib/${viewer.username}`}>My crib</NavLink>
              <NavLink href="/neighbors">
                Neighbors
                {requests > 0 && (
                  <span className="ml-1.5 rounded-full bg-marigold px-2 text-sm text-ink">
                    {requests}
                    <span className="sr-only"> friend requests</span>
                  </span>
                )}
              </NavLink>
              <NavLink href="/cliques">Cliques</NavLink>
              <NavLink href="/blocks">Blocks</NavLink>
              <NavLink href="/paint-shop">Paint Shop</NavLink>
            </nav>
            <form action={logOut}>
              <button type="submit" className="min-h-10 px-2 font-semibold hover:underline">
                Log out
              </button>
            </form>
          </>
        ) : (
          <>
            <nav
              aria-label="Main"
              className="order-last flex w-full gap-1 overflow-x-auto sm:order-none sm:w-auto"
            >
              <NavLink href="/neighbors">Neighbors</NavLink>
              <NavLink href="/cliques">Cliques</NavLink>
              <NavLink href="/blocks">Blocks</NavLink>
            </nav>
            <div className="flex items-center gap-2">
              <NavLink href="/login">Log in</NavLink>
              <Link href="/signup" className="btn">
                Sign up
              </Link>
            </div>
          </>
        )}
      </div>
    </header>
  );
}
