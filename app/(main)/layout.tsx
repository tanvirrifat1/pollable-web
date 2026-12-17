import { MobileNav } from "@/components/app/MobileNav";
import { TopNav } from "@/components/app/TopNav";

export default function MainLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-screen flex-1 flex-col bg-white">
      <TopNav />
      <div className="mx-auto w-full max-w-7xl flex-1 px-4 pb-24 pt-6 sm:px-6 lg:pb-6">{children}</div>
      <MobileNav />
    </div>
  );
}
