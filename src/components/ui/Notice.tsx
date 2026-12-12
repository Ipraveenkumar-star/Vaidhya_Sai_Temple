export function Notice({ children, tone = "info" }: { children: React.ReactNode; tone?: "info" | "warn" }) {
  const style = tone === "warn" ? "border-maroon bg-maroon/5 text-maroon-deep" : "border-gold bg-cream text-ink";
  return <p role="note" className={`rounded-lg border-l-4 px-4 py-3 text-sm ${style}`}>{children}</p>;
}
