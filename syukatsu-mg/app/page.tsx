"use client";

import { ApplicationBoard } from "./components/application-board";
import { createSampleApplications } from "./domain/application";

const demoApplications = createSampleApplications().map((application) => ({
  ...application,
  portalUrl: "",
  personalId: "",
  notes: "",
}));

export default function Home() {
  return <ApplicationBoard applications={demoApplications} readOnly />;
}
