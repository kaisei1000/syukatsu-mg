"use client";

import type { Application } from "../domain/application";
import { isTerminalStage } from "../domain/application";

function escapeIcs(value: string) {
  return value
    .replaceAll("\\", "\\\\")
    .replaceAll("\n", "\\n")
    .replaceAll(",", "\\,")
    .replaceAll(";", "\\;");
}

function dateValue(value: string) {
  return value.replaceAll("-", "");
}

export function downloadDeadlineCalendar(applications: Application[]) {
  const events = applications
    .filter((application) => application.nextDate && !isTerminalStage(application.stage))
    .map((application) => [
      "BEGIN:VEVENT",
      `UID:${escapeIcs(application.id)}@syukatsu-board`,
      `DTSTART;VALUE=DATE:${dateValue(application.nextDate)}`,
      `SUMMARY:${escapeIcs(`${application.name}｜${application.nextAction || "選考予定"}`)}`,
      `DESCRIPTION:${escapeIcs(`${application.applicationType}・${application.stage}`)}`,
      "BEGIN:VALARM",
      "TRIGGER:-P7D",
      "ACTION:DISPLAY",
      "DESCRIPTION:締切まで7日",
      "END:VALARM",
      "BEGIN:VALARM",
      "TRIGGER:-P3D",
      "ACTION:DISPLAY",
      "DESCRIPTION:締切まで3日",
      "END:VALARM",
      "BEGIN:VALARM",
      "TRIGGER:-P1D",
      "ACTION:DISPLAY",
      "DESCRIPTION:締切まで1日",
      "END:VALARM",
      "END:VEVENT",
    ].join("\r\n"));

  if (!events.length) return false;

  const content = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Syukatsu Board//Deadline Calendar//JA",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    ...events,
    "END:VCALENDAR",
  ].join("\r\n");

  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "syukatsu-deadlines.ics";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  return true;
}

