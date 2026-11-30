import React from "react";
import { getPublicProgrammeData } from "@/lib/programme/publicData";
import { ApplicationForm } from "@/components/public/ApplicationForm";

export const dynamic = "force-dynamic";

export default async function ApplyPage() {
  const programme = await getPublicProgrammeData();
  return <ApplicationForm programme={programme} />;
}
