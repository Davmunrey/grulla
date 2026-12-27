// @vitest-environment jsdom
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { LandingPage } from "@/components/landing/landing-page";
import { AuditorsPage } from "@/components/public/auditors-page";
import { HelpPage } from "@/components/public/help-page";
import { PeopleScene, type Scene } from "@/components/public/people";
import { loadHome } from "@/lib/catalog/frameworks";
import en from "../../messages/en.json";
import { renderWithProviders } from "./render";

// People at work on the public site (landing-legal amendment A13, issue 890).
vi.mock("next/navigation", () => ({ usePathname: () => "/" }));
afterEach(cleanup);

const WEB = join(import.meta.dirname, "../..");
const { team: teamPhoto, company, consultancy, auditor, ...scenes } = en.people;
const readers = { company, consultancy, auditor };
const SCENES = Object.keys(scenes) as Scene[];
const files = (img: Element) => [img.getAttribute("src")!, ...(img.getAttribute("srcset") ?? "").split(",").map((s) => s.trim().split(" ")[0]!)].filter(Boolean);

it("gives every scene a photo that exists, loads late and keeps its place", () => {
  expect(SCENES).toHaveLength(9);
  for (const scene of SCENES) {
    renderWithProviders(<PeopleScene scene={scene} />);
    const figure = screen.getByRole("figure");
    const img = within(figure).getByRole("img", { name: scenes[scene].alt });
    for (const file of files(img)) expect(existsSync(join(WEB, "public", file)), file).toBe(true);
    expect(img.getAttribute("loading")).toBe("lazy");
    expect(img.getAttribute("width") && img.getAttribute("height")).toBeTruthy();
    expect(within(figure).getByText(scenes[scene].line)).toBeTruthy();
    cleanup();
  }
});

it("shows the team of the home with the tasks of the sample plan, and a photo for each reader", () => {
  renderWithProviders(<LandingPage catalog={loadHome(join(WEB, "../../catalog"))} />);
  const team = screen.getByRole("region", { name: en.landing.team.title });
  expect(within(team).getAllByRole("listitem").map((li) => li.querySelector(".team-role")!.textContent)).toEqual(["Systems team", "Management", "Purchasing"]);
  // The same rows as the plan in the registers: the home never tells two stories about one task.
  const plan = en.landing.view.breadth.plan;
  for (const task of [plan.accounts, plan.restore, plan.supplier]) expect(screen.getAllByText(new RegExp(task)).length, task).toBeGreaterThan(1);
  expect(within(team).getByText(en.landing.sample)).toBeTruthy();
  for (const { alt } of [teamPhoto, ...Object.values(readers)]) {
    const img = screen.getByRole("img", { name: alt });
    for (const file of files(img)) expect(existsSync(join(WEB, "public", file)), file).toBe(true);
  }
});

it("puts one scene on a subpage", () => {
  for (const Page of [AuditorsPage, HelpPage]) {
    renderWithProviders(<Page />);
    expect(document.querySelectorAll(".people-scene")).toHaveLength(1);
    cleanup();
  }
});

it("never presents the people of the photos as the Grulla team, customers or partners", () => {
  // The owner asked for no note on the photos (27/12/2026), so the texts beside them carry the whole care.
  const texts = Object.values(en.people).flatMap((scene) => Object.values(scene)).join(" ") + en.landing.team.title + en.landing.team.body;
  expect(texts).not.toMatch(/illustrative|\bour (team|people|customers|clients|partners)|the Grulla team|\bmeet /i);
});

it("records the source of every photo", () => {
  const notices = readFileSync(join(WEB, "../../THIRD_PARTY_NOTICES.md"), "utf8");
  for (const file of readdirSync(join(WEB, "public/people"))) expect(notices, file).toContain(`\`${file.replace(/(-\d+)?\.webp$/, "")}\``);
});
