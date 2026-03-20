const { ClosetCategory, ThemePreference, TripType } = require("@prisma/client");
const { item } = require("./seed-helpers.cjs");

const SEASONS = {
  ALL: ["All season"],
  SUMMER: ["Summer", "All season"],
  WINTER: ["Winter", "All season"],
  MONSOON: ["Monsoon", "All season"],
  COOL: ["Winter", "Monsoon", "All season"],
  EVENT: ["Summer", "Winter", "All season"],
};

const OCCASIONS = {
  DAILY: ["Everyday"],
  OFFICE: ["Office", "Everyday"],
  TRAVEL: ["Travel", "Everyday"],
  EVENING: ["Evening", "Event"],
  WORKOUT: ["Workout"],
  EVENT: ["Event", "Evening"],
  VACATION: ["Vacation", "Travel"],
  OFFICE_TRAVEL: ["Office", "Travel"],
  FESTIVE: ["Event", "Evening", "Festive", "Wedding"],
  DINNER: ["Evening", "Date night", "Event"],
  FAMILY: ["Everyday", "Travel", "Event"],
};

module.exports = {
  ClosetCategory,
  ThemePreference,
  TripType,
  SEASONS,
  OCCASIONS,
  item,
};
