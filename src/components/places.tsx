import Link from "next/link";
import { mediaUrl } from "@/lib/env";
import type { CliqueCardRow } from "@/lib/places";
import { parseTheme, themeStyle } from "@/lib/theme";
import { Avatar } from "./avatar";

export const count = (n: number, one: string, many: string) =>
  `${n.toLocaleString("en")} ${n === 1 ? one : many}`;

/** Shapes a Clique for the components that draw a neighbor. */
export const asPerson = (clique: { slug: string; name: string; photo_path: string | null }) => ({
  username: clique.slug,
  display_name: clique.name,
  avatar_path: clique.photo_path,
});

export function BlockLinks({ blocks }: { blocks: { slug: string; name: string }[] }) {
  return (
    <ul className="box-body flex flex-wrap gap-2">
      {blocks.map((block) => (
        <li key={block.slug}>
          <Link href={`/block/${block.slug}`} className="sign text-sm">
            {block.name}
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function CliqueLinks({
  cliques,
  waiting = {},
}: {
  cliques: { id: string; slug: string; name: string; photo_path: string | null }[];
  waiting?: Record<string, number>;
}) {
  return (
    <ul className="box-body space-y-2">
      {cliques.map((clique) => (
        <li key={clique.id} className="flex items-center gap-2">
          <Avatar person={asPerson(clique)} className="size-9" />
          <span className="min-w-0">
            <Link href={`/clique/${clique.slug}`} className="link">
              {clique.name}
            </Link>
            {waiting[clique.id] > 0 && (
              <span className="block text-sm">{waiting[clique.id]} waiting to get in</span>
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** A Clique in a list, wearing its own paint. */
export function CliqueCard({ clique, waiting = 0 }: { clique: CliqueCardRow; waiting?: number }) {
  const theme = parseTheme(clique.theme);
  return (
    <li
      className="border-2 border-ink p-4"
      style={themeStyle(theme, theme.image && mediaUrl("images", theme.image))}
    >
      <div className="box h-full">
        <h3 className="box-title text-lg">{clique.name}</h3>
        <div className="box-body flex gap-3">
          <Avatar person={asPerson(clique)} className="size-20" />
          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-sm">
              {count(clique.member_count, "member", "members")}
              {clique.join_mode === "ask" && ", ask to join"}
            </p>
            {clique.about && <p className="line-clamp-2 text-sm">{clique.about}</p>}
            <p>
              <Link href={`/clique/${clique.slug}`} className="link">
                Pull up<span className="sr-only"> to {clique.name}</span>
              </Link>
            </p>
            {waiting > 0 && <p className="text-sm font-bold">{waiting} waiting to get in</p>}
          </div>
        </div>
      </div>
    </li>
  );
}

export function SearchForm({
  action,
  search,
  label,
}: {
  action: string;
  search: string;
  label: string;
}) {
  return (
    <form action={action} role="search" className="flex max-w-lg gap-2">
      <input
        type="search"
        name="q"
        key={search}
        defaultValue={search}
        aria-label={`Search by ${label.toLowerCase()}`}
        placeholder={label}
        className="field"
      />
      <button type="submit" className="btn">
        Search
      </button>
    </form>
  );
}
