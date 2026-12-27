import type { BlockRow } from "@/lib/places";
import { Field } from "./form";

/** The fields shared by starting a Clique and running one. */
export function CliqueFields({
  blocks,
  clique,
}: {
  blocks: BlockRow[];
  clique: { name: string; about: string; join_mode: string; block_id: string | null };
}) {
  const options = (kind: string) =>
    blocks
      .filter((block) => block.kind === kind)
      .map((block) => (
        <option key={block.id} value={block.id}>
          {block.name}
        </option>
      ));
  return (
    <>
      <Field label="Name" name="name" required maxLength={50} defaultValue={clique.name} />
      <Field
        area
        rows={4}
        label="What it’s about"
        name="about"
        maxLength={1000}
        defaultValue={clique.about}
      />
      <fieldset className="space-y-1">
        <legend className="label">Who can join</legend>
        {[
          ["open", "Anybody"],
          ["ask", "People you approve"],
        ].map(([value, label]) => (
          <label key={value} className="flex min-h-8 items-center gap-2">
            <input
              type="radio"
              name="join_mode"
              value={value}
              defaultChecked={clique.join_mode === value}
              className="size-5 accent-royal"
            />
            {label}
          </label>
        ))}
        <p className="hint">Everybody can read a Clique. Only members can post in it.</p>
      </fieldset>
      <div>
        <label htmlFor="block" className="label">
          Home block (optional)
        </label>
        <select
          id="block"
          name="block_id"
          className="field"
          defaultValue={clique.block_id ?? ""}
          aria-describedby="block-hint"
        >
          <option value="">No block</option>
          <optgroup label="Cities">{options("city")}</optgroup>
          <optgroup label="HBCUs">{options("hbcu")}</optgroup>
        </select>
        <p id="block-hint" className="hint">
          Your Clique gets listed on that block’s page.
        </p>
      </div>
    </>
  );
}
