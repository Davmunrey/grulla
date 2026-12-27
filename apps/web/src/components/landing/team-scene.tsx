"use client";

import { useFormatter, useTranslations } from "next-intl";
import fixture from "@/content/landing-fixture.json";

/** The open tasks of the sample plan, as the register further down shows them, each with its requirement. */
const TASKS = [
  { key: "accounts", owner: "systems", code: "op.acc.4" },
  { key: "restore", owner: "direction", code: "op.cont.3" },
  { key: "supplier", owner: "buying", code: "op.ext.2" },
] as const;

/** The people behind the requirements (landing-legal amendment A13): each open task flies to whoever answers for it.
 *  The photo is of models: no text presents them as the Grulla team or as customers. */
export function TeamScene() {
  const t = useTranslations("landing");
  const people = useTranslations("people");
  const plan = useTranslations("landing.view.breadth.plan");
  const format = useFormatter();
  return <section className="team" aria-labelledby="team-title">
    <div className="team-stage">
      <div className="team-photo">
        {/* eslint-disable-next-line @next/next/no-img-element -- a static export has no image server */}
        <img src="/people/team.webp" srcSet="/people/team-1000.webp 1000w, /people/team.webp 1800w" sizes="100vw" alt={people("team.alt")} width={1800} height={1192} loading="lazy" decoding="async" />
      </div>
      <div className="team-copy">
        <h2 id="team-title" className="landing-h2">{t("team.title")}</h2>
        <p>{t("team.body")}</p>
      </div>
      <ul className="team-parts">{TASKS.map(({ key, owner, code }) => <li key={key}>
        <p className="team-role">{plan(owner)}</p>
        <p className="team-task"><span className="lv-code">{code}</span> {plan(key)}</p>
        <p className="team-due">{format.dateTime(new Date(`${fixture.breadth.plan[key]}T00:00:00Z`), { dateStyle: "medium", timeZone: "UTC" })}</p>
      </li>)}</ul>
      <p className="team-note">{t("sample")}</p>
    </div>
  </section>;
}
