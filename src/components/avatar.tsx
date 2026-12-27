import { mediaUrl } from "@/lib/env";

const COLORS = ["#2438d6", "#d3134f", "#0b7a5b", "#8a3ffc", "#b34700", "#17153b"];

/** A neighbor's photo, or their initial on a color that stays the same for them. */
export function Avatar({
  person,
  className = "size-11",
}: {
  person: { username: string; display_name: string; avatar_path: string | null };
  className?: string;
}) {
  if (person.avatar_path) {
    return (
      <img
        src={mediaUrl("images", person.avatar_path)}
        alt=""
        loading="lazy"
        className={`${className} aspect-square shrink-0 object-cover`}
      />
    );
  }
  const seed = [...person.username].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return (
    <span
      aria-hidden="true"
      className={`${className} @container inline-grid aspect-square shrink-0 place-items-center align-top text-white`}
      style={{ background: COLORS[seed % COLORS.length] }}
    >
      <span className="font-bubble text-[55cqw] leading-none">
        {[...person.display_name.trim()][0]?.toUpperCase()}
      </span>
    </span>
  );
}
