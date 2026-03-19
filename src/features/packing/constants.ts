import { TripType } from "@prisma/client";

export const tripTypeOptions = [
  TripType.LEISURE,
  TripType.BUSINESS,
  TripType.EVENT,
  TripType.BEACH,
  TripType.ADVENTURE,
] as const;

export const packingOccasionOptions = [
  "Everyday",
  "Office",
  "Travel",
  "Evening",
  "Workout",
  "Event",
  "Vacation",
] as const;

export const packingListViews = [
  { id: "active", label: "Active trips" },
  { id: "archived", label: "Archived" },
  { id: "all", label: "All trips" },
] as const;
