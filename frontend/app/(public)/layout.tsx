import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { WhatsAppFAB } from "@/components/ui/WhatsAppFAB";
import { ComingSoonView } from "@/components/ui/ComingSoonView";
import { isComingSoonEnabled } from "@/lib/comingSoon";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
    if (isComingSoonEnabled()) {
        return <ComingSoonView />;
    }

    return (
        <>
            <Navbar />
            <main className="min-h-screen">{children}</main>
            <Footer />
            <WhatsAppFAB />
        </>
    );
}
