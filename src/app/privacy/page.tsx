import React from "react";
import { getPublicProgrammeData } from "@/lib/programme/publicData";
import { PrivacyContent } from "@/components/public/PrivacyContent";

export const dynamic = "force-dynamic";

export default async function PrivacyPage() {
  const programme = await getPublicProgrammeData();
  return <PrivacyContent contactEmail={programme.contactEmail} />;
}
