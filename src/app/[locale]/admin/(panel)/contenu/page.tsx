import { adminPage } from "@/lib/admin-page";
import { AdminForm, Card, LTextField } from "@/components/admin/ui";
import { Forbidden } from "@/components/admin/Forbidden";
import { FeaturesEditor } from "@/components/admin/FeaturesEditor";
import { saveAboutContent, saveFeatures, saveHomeContent, saveSocial } from "@/app/actions/admin";
import { getSiteContent } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function ContentAdmin({ params }: PageProps<"/[locale]/admin/contenu">) {
  const { t, forbidden, ct, full } = await adminPage((await params).locale, "admin");
  if (forbidden) return <Forbidden text={t.common.forbidden} />;
  const { settings: s } = await getSiteContent();
  const tc = t.content;
  return (
    <div className="space-y-6">
      <h1 className="text-2xl">{tc.title}</h1>
      <Card title={tc.home}>
        <AdminForm t={ct} action={saveHomeContent}>
          <LTextField name="hero_title" label={tc.heroTitle} value={s.home.hero_title} required />
          <LTextField name="hero_subtitle" label={tc.heroSubtitle} value={s.home.hero_subtitle} multiline rows={2} />
          <LTextField name="intro_title" label={tc.introTitle} value={s.home.intro_title} />
          <LTextField name="intro_text" label={tc.introText} value={s.home.intro_text} multiline rows={4} />
        </AdminForm>
      </Card>
      <Card title={tc.about}>
        <AdminForm t={ct} action={saveAboutContent}>
          {(["welcome", "philosophy", "hospitality", "comfort", "location", "experience"] as const).map((k) => (
            <LTextField key={k} name={k} label={full.about[k]} value={s.about[k]} multiline rows={3} />
          ))}
        </AdminForm>
      </Card>
      <Card title={tc.features}>
        <AdminForm t={ct} action={saveFeatures}>
          <FeaturesEditor initial={s.features.items} labels={{ verified: tc.featureVerified, add: tc.addFeature, remove: t.common.delete }} />
        </AdminForm>
      </Card>
      <Card title={tc.social}>
        <AdminForm t={ct} action={saveSocial} className="grid gap-4 md:grid-cols-2">
          {(["facebook", "instagram", "tiktok", "tripadvisor"] as const).map((k) => (
            <div key={k}><label className="admin-label capitalize" htmlFor={k}>{k}</label><input id={k} name={k} type="url" placeholder="https://" defaultValue={s.social[k]} className="admin-input" dir="ltr" /></div>
          ))}
        </AdminForm>
      </Card>
    </div>
  );
}
