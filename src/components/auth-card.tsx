export function AuthCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="shell max-w-md">
      <h1 className="mb-4 font-bubble text-3xl">{title}</h1>
      <div className="box box-body space-y-4">{children}</div>
    </div>
  );
}
