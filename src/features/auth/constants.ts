export const stylePreferenceOptions = [
  "Minimal",
  "Classic",
  "Streetwear",
  "Smart casual",
  "Elevated basics",
  "Bold color",
  "Formal polish",
  "Athleisure",
] as const;

export const commonUseCaseOptions = [
  "Office days",
  "Travel",
  "Weekend outings",
  "Fitness",
  "Events",
  "Date nights",
  "Remote work",
  "Family functions",
] as const;

export const wardrobeGoalOptions = [
  "Pack faster",
  "Buy less, wear more",
  "Improve outfit planning",
  "Track cost per wear",
  "Reduce clutter",
  "Build capsule wardrobe",
] as const;

export const fitPreferenceOptions = [
  "Slim fit",
  "Regular fit",
  "Relaxed fit",
  "Oversized",
  "Tailored",
  "Stretch-friendly",
] as const;

export const notificationPreferenceOptions = [
  "Weekly wardrobe digest",
  "Packing reminders",
  "Usage insights",
  "New recommendation drops",
  "Low rotation alerts",
] as const;

export function normalizeSelectedOptions<T extends readonly string[]>(
  values: string[] | undefined,
  options: T,
): T[number][] {
  if (!values?.length) {
    return [];
  }

  const optionSet = new Set<string>(options);

  return values.filter((value): value is T[number] => optionSet.has(value));
}
