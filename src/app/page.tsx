import React from "react";
import { getPublicProgrammeData } from "@/lib/programme/publicData";
import { LandingContent } from "@/components/public/LandingContent";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const programme = await getPublicProgrammeData();
  return <LandingContent programme={programme} />;
}
