import { themeStyle, type Theme } from "@/lib/theme";
import { Avatar } from "./avatar";

export type MiniCribPerson = {
  username: string;
  display_name: string;
  avatar_path: string | null;
  headline: string;
  about: string;
};

const FRIENDS = ["Tasha", "Dre", "Imani", "Los"].map((name) => ({
  username: name.toLowerCase(),
  display_name: name,
  avatar_path: null,
}));

/** A small, non-interactive crib that shows what a theme looks like. */
export function MiniCrib({
  theme,
  imageUrl,
  person,
}: {
  theme: Theme;
  imageUrl?: string | null;
  person: MiniCribPerson;
}) {
  return (
    <div
      className="grid gap-3 border-2 border-ink p-4 text-sm sm:grid-cols-[9rem_1fr] sm:p-6"
      style={themeStyle(theme, imageUrl)}
    >
      <div className="box self-start">
        <p className="box-title text-lg">{person.display_name}</p>
        <div className="box-body">
          <Avatar person={person} className="w-full max-sm:w-24" />
          <p className="mt-2 font-semibold">“{person.headline}”</p>
        </div>
      </div>
      <div className="min-w-0 space-y-3">
        <div className="box">
          <p className="box-title">About {person.display_name}</p>
          <div className="box-body space-y-1">
            <p className="line-clamp-4 whitespace-pre-wrap">{person.about}</p>
            <p>
              <span className="link">This is a link</span>
            </p>
          </div>
        </div>
        <div className="box">
          <p className="box-title">Top 8</p>
          <div className="box-body grid grid-cols-4 gap-2 text-center">
            {FRIENDS.map((friend) => (
              <div key={friend.username} className="min-w-0">
                <Avatar person={friend} className="w-full" />
                <span className="link">{friend.display_name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
