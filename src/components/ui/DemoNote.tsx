import { getTranslations } from "next-intl/server";
import { getSiteMode } from "@/config/temple";
import { Notice } from "./Notice";

/** Shown at the top of every content page on the demo build only. */
export async function DemoNote({ locale }: { locale: string }) {
  if (getSiteMode() !== "demo") return null;
  const t = await getTranslations({ locale, namespace: "Page" });
  return (
    <div className="mx-auto max-w-4xl px-4 pt-8">
      <Notice tone="warn">{t("demoNote")}</Notice>
    </div>
  );
}
