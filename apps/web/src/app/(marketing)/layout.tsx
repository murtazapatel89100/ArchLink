import { Footer } from "@/components/marketing/Footer";
import { NavAccountSlot } from "@/components/marketing/NavAccountSlot";
import { Navbar } from "@/components/marketing/Navbar";
import { ToastViewport } from "@/components/ToastViewport";

export default function MarketingLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <Navbar account={<NavAccountSlot />} />
      <main className="flex flex-1 flex-col">{children}</main>
      <Footer />
      <ToastViewport />
    </>
  );
}
