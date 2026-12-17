import { LeftNav } from "@/components/feed/LeftNav";

/** Pages that show the left navigation column. */
export default function NavLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex gap-6">
      <LeftNav />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
