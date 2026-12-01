import { ArrowRight } from "lucide-react";
import { Fragment } from "react";
import { HelixRibbonHero, type HelixProject } from "@/components/ui/HelixRibbonHero";
import { SITE } from "@/data/content";
import { WORDPRESS_SITES } from "@/data/wordpressSites";

/** The six sites in the hero's closing grid, in order. */
const GRID: readonly (typeof WORDPRESS_SITES)[number]["name"][] = [
  "Treeservices Buffalo NY",
  "The Buffalo Tree Team",
  "Boston NY Tree Service",
  "Stump Grinding Albany NY",
  "Rochester Fencing",
  "KD Nursery",
];
const rank = (name: (typeof GRID)[number]) => (GRID.includes(name) ? GRID.indexOf(name) : GRID.length);

/**
 * Every WordPress site rides the ribbon; the GRID six go first so they fill the
 * closing grid. The ribbon needs 3:2 crops of the landing screens, kept in
 * /public/images/ribbon under the same file names as the reel's portrait crops.
 */
const RIBBON: HelixProject[] = [...WORDPRESS_SITES]
  .sort((a, b) => rank(a.name) - rank(b.name))
  .map((site) => ({ src: site.image.replace("/images/projects/", "/images/ribbon/"), title: site.name }));

/** The line under the project count, joined by arrows. */
const STEPS = ["Concept", "Design", "Build", "Launch"];

export function Hero() {
  return (
    <HelixRibbonHero
      id="home"
      label={`${SITE.name}, Software Engineer and AI Builder`}
      greeting="Hey, I'm"
      name="Basith"
      portrait="/images/portrait.webp"
      portraitAlt={`Portrait of ${SITE.name}`}
      projects={RIBBON}
      count={
        <>
          <span className="font-display block text-6xl font-normal leading-none">15+</span>
          <span className="mt-1 block text-[#f4f2ee]">Projects Built &amp; Launched</span>
          <span className="mt-2 flex items-center gap-1.5 whitespace-nowrap text-sm font-bold normal-case leading-snug tracking-normal text-[#f4f2ee]">
            {STEPS.map((step, i) => (
              <Fragment key={step}>
                {i > 0 && <ArrowRight size={16} strokeWidth={3.5} className="shrink-0 text-brand" aria-hidden="true" />}
                <span>{step}</span>
              </Fragment>
            ))}
          </span>
        </>
      }
      bio={`${SITE.name} is a software engineer and AI builder creating web platforms, AI systems and automation from Sri Lanka.`}
      // the preloader covers the page for about this long
      introDelay={2.2}
    />
  );
}
