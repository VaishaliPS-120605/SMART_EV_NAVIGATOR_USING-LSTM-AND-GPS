import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

const indianNumberFormatter = new Intl.NumberFormat("en-IN");
const indianCurrencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

export function formatIndianNumber(value: number | string, digits = 1) {
  const number = typeof value === "string" ? Number(value) : value;
  if (Number.isNaN(number)) return "0";
  return indianNumberFormatter
    .format(Number(number.toFixed(digits)));
}

export function formatIndianCurrency(value: number | string) {
  const number = typeof value === "string" ? Number(value) : value;
  if (Number.isNaN(number)) return "₹0.00";
  return indianCurrencyFormatter.format(number);
}
