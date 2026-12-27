import { useTranslations } from "next-intl";

/** The scenes with people, one for each subpage that has one. The home has its own (`team-scene.tsx`). */
export type Scene = "product" | "ens" | "security" | "clients" | "audit" | "rehearsal" | "frameworks" | "framework" | "help";

/** One photo of people at work beside one sentence about them (landing-legal amendment A13). The people are models of
 *  a stock library: the caption says so, and no text presents them as the Grulla team or as customers. */
export function PeopleScene({ scene, flip = false }: { scene: Scene; flip?: boolean }) {
  const t = useTranslations("people");
  return <figure className="people-scene" data-flip={flip || undefined}>
    <div className="people-photo">
      {/* eslint-disable-next-line @next/next/no-img-element -- a static export has no image server */}
      <img src={`/people/${scene}.webp`} srcSet={`/people/${scene}-800.webp 800w, /people/${scene}.webp 1600w`} sizes="(min-width: 64rem) 60vw, 100vw"
        alt={t(`${scene}.alt`)} width={1600} height={1067} loading="lazy" decoding="async" />
    </div>
    <figcaption>
      <p className="people-line">{t(`${scene}.line`)}</p>
      <p className="people-note">{t("note")}</p>
    </figcaption>
  </figure>;
}
