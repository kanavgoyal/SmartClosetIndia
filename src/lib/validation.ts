import { z } from "zod";

export const selectionMessage = "Choose at least one option.";

export const emailSchema = z.string().email("Enter a valid email address.");

export const citySchema = z
  .string()
  .min(2, "Enter your city or primary location.")
  .max(80, "Keep location under 80 characters.");

export const nameSchema = z
  .string()
  .min(2, "Name must be at least 2 characters.")
  .max(80, "Name is too long.");
