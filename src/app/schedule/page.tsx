import React from "react";
import { getUpcomingWeekSchedule } from "@/lib/anilist";
import { ScheduleClient } from "@/components/schedule/ScheduleClient";
import type { AiringScheduleItem } from "@/types/anime";

export const dynamic = "force-dynamic";

export default async function SchedulePage() {
  let items: AiringScheduleItem[] = [];
  try {
    items = await getUpcomingWeekSchedule();
  } catch {
    items = [];
  }

  return <ScheduleClient items={items} />;
}
