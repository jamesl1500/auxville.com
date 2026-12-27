import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  deleteClique,
  dropMember,
  saveClique,
  saveCliquePhoto,
  setMember,
} from "@/app/actions/cliques";
import { ActionButton } from "@/components/action-button";
import { Avatar } from "@/components/avatar";
import { AvatarUpload } from "@/components/avatar-upload";
import { CliqueFields } from "@/components/clique-fields";
import { ActionForm } from "@/components/form";
import { Loading } from "@/components/loading";
import { asPerson } from "@/components/places";
import { requireViewer, type Person } from "@/lib/data";
import { getBlocks, getClique, getMembers } from "@/lib/places";

export const metadata: Metadata = { title: "Run my Clique" };

export default function EditCliquePage(props: PageProps<"/clique/[slug]/edit">) {
  return (
    <Suspense fallback={<Loading />}>
      <EditCliqueContent {...props} />
    </Suspense>
  );
}

async function EditCliqueContent({ params }: PageProps<"/clique/[slug]/edit">) {
  const [viewer, clique] = await Promise.all([
    requireViewer(),
    params.then(({ slug }) => getClique(slug)),
  ]);
  if (clique?.owner_id !== viewer.id) notFound();
  const { id } = clique;
  const [blocks, waiting, members, removed] = await Promise.all([
    getBlocks(),
    getMembers(id, "pending"),
    getMembers(id, "member"),
    getMembers(id, "removed"),
  ]);
  const others = members.filter((person) => person.id !== viewer.id);

  return (
    <div className="shell max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-bubble text-3xl">Run {clique.name}</h1>
        <Link href={`/clique/${clique.slug}`} className="btn btn-quiet">
          Back to the Clique
        </Link>
      </div>

      {waiting.length > 0 && (
        <section id="requests" className="box">
          <h2 className="box-title">Waiting to get in</h2>
          <People people={waiting}>
            {(person) => (
              <>
                <ActionButton
                  action={setMember.bind(null, id, person.id, "member")}
                  label="Let in"
                  about={person.display_name}
                />
                <ActionButton
                  action={dropMember.bind(null, id, person.id)}
                  label="Decline"
                  about={person.display_name}
                  quiet
                />
              </>
            )}
          </People>
        </section>
      )}

      <section className="box">
        <h2 className="box-title">Photo</h2>
        <div className="box-body">
          <AvatarUpload person={asPerson(clique)} action={saveCliquePhoto.bind(null, id)} />
        </div>
      </section>

      <section className="box">
        <h2 className="box-title">Details</h2>
        <div className="box-body">
          <ActionForm action={saveClique.bind(null, id)} submit="Save">
            <CliqueFields blocks={blocks} clique={clique} />
          </ActionForm>
        </div>
      </section>

      <section className="box">
        <h2 className="box-title">Members</h2>
        {others.length > 0 ? (
          <People people={others}>
            {(person) => (
              <ActionButton
                action={setMember.bind(null, id, person.id, "removed")}
                label="Remove"
                about={person.display_name}
                confirm={`Remove ${person.display_name}? They can’t rejoin unless you allow it.`}
                quiet
              />
            )}
          </People>
        ) : (
          <p className="box-body">It’s just you so far.</p>
        )}
      </section>

      {removed.length > 0 && (
        <section className="box">
          <h2 className="box-title">Removed</h2>
          <People people={removed}>
            {(person) => (
              <ActionButton
                action={dropMember.bind(null, id, person.id)}
                label="Allow back"
                about={person.display_name}
                quiet
              />
            )}
          </People>
        </section>
      )}

      <section className="box">
        <h2 className="box-title">Close the Clique</h2>
        <div className="box-body space-y-3">
          <p>
            This deletes the Clique for good. Its posts stay on the cribs of whoever posted them.
          </p>
          <ActionButton
            action={deleteClique.bind(null, id)}
            label="Delete this Clique"
            confirm={`Delete ${clique.name} for good?`}
            quiet
          />
        </div>
      </section>
    </div>
  );
}

function People({
  people,
  children,
}: {
  people: Person[];
  children: (person: Person) => React.ReactNode;
}) {
  return (
    <ul className="box-body space-y-3">
      {people.map((person) => (
        <li key={person.id} className="flex flex-wrap items-center gap-3">
          <Avatar person={person} />
          <Link href={`/crib/${person.username}`} className="link mr-auto">
            {person.display_name}
          </Link>
          {children(person)}
        </li>
      ))}
    </ul>
  );
}
