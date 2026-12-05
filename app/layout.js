import "./globals.css";
import { inter, instrumentSerif } from "./fonts";

export const metadata = {
  title: "Aurelia — Automation Studio",
  description:
    "Inbound triage, handled before anyone opens a ticket. A small automation console for classifying, extracting, routing and drafting replies.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${inter.variable} ${instrumentSerif.variable}`}>
      <body>{children}</body>
    </html>
  );
}
