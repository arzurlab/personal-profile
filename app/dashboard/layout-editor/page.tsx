import { editableProfile, ensureProfile } from "@/lib/data";
import { db } from "@/lib/db";
import { defaultTheme, themeConfig } from "@/lib/validation";
import { PageHeader } from "@/components/dashboard-ui";
import { LayoutEditor } from "@/components/layout-editor";

export const dynamic = "force-dynamic";

export default async function Page() {
  const profile = await ensureProfile();
  const activeTheme = await db.theme.findFirst({
    where: { profileId: "main", isActive: true },
    orderBy: { createdAt: "asc" },
  });
  const editable = editableProfile(profile);
  const theme = themeConfig.safeParse(activeTheme?.configuration).data || defaultTheme;

  return (
    <>
      <PageHeader
        eyebrow="Page builder"
        title="Layout & Widget Designer"
        description="Drag and drop built-in modules, create your own custom widgets, and manage your guns.lol-style audio playlist."
      />
      <LayoutEditor
        initialProfile={{
          displayName: editable.displayName,
          username: editable.username,
          bio: editable.bio,
          status: editable.status,
          avatarUrl: editable.avatarUrl,
          bannerUrl: editable.bannerUrl,
          musicUrl: editable.musicUrl,
          trackTitle: editable.trackTitle,
          trackArtist: editable.trackArtist,
          socialLinks: editable.socialLinks,
          extras: editable.extras,
        }}
        theme={theme}
      />
    </>
  );
}
