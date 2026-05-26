import { LiveEvent } from "@shared/api";

export type EventsResponse = {
  events: LiveEvent[];
  source: "rapidapi" | "ticketmaster" | "generated";
};

export async function fetchEvents(
  lat: number,
  lng: number,
  locationName?: string,
): Promise<EventsResponse> {
  try {
    const params = new URLSearchParams({ lat: String(lat), lng: String(lng) });
    if (locationName) params.set("location", locationName);
    const res = await fetch(`/api/events?${params.toString()}`);
    if (!res.ok) return { events: [], source: "generated" };
    const data = (await res.json()) as EventsResponse;
    return { events: data.events ?? [], source: data.source ?? "generated" };
  } catch {
    return { events: [], source: "generated" };
  }
}
