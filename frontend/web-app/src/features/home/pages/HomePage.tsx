import { useCurrentUser } from "@/features/auth";
import { HeroSection } from "../components/HeroSection";
import { ServicesSection } from "../components/ServicesSection";
import { TrustSection } from "../components/TrustSection";

export function HomePage() {
  const currentUser = useCurrentUser();

  return (
    <>
      <HeroSection />
      <ServicesSection />
      {currentUser.isSuccess && currentUser.data === null && <TrustSection />}
    </>
  );
}
