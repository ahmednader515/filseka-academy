import { getServerSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { HomepageSettingsForm } from "./HomepageSettingsForm";
import { getHomepageSettings } from "@/lib/db";
import { getServerTranslator } from "@/lib/i18n/server";
import { getHomepageSound } from "@/lib/homepage-sound";
import { HomepageSoundSettings } from "./HomepageSoundSettings";

export default async function DashboardHomepageSettingsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");
  if (session.user.role !== "ADMIN" && session.user.role !== "ASSISTANT_ADMIN") redirect("/dashboard");
  const t = await getServerTranslator();

  const settings = await getHomepageSettings();
  return (
    <div>
      <h2 className="text-xl font-bold text-[var(--color-foreground)]">
        {t("dashboardNav.homepageSettings", "Homepage settings")}
      </h2>
      <p className="mt-1 text-sm text-[var(--color-muted)]">
        {t(
          "dashboard.homepageSettingsDescription",
          "Manage homepage text in Arabic and English.",
        )}
      </p>
      <a className="my-5 block underline" href="/dashboard/settings/site">إعدادات الهوية والصور والتواصل والصفحات وSEO</a>
      <HomepageSoundSettings initial={await getHomepageSound()} />
      <HomepageSettingsForm initialSettings={settings} />
    </div>
  );
}
