// ordo-ignore MODULE-8: shadcn generates this file as utils.ts with cn(), and its docs and CLI expect that path.
import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
