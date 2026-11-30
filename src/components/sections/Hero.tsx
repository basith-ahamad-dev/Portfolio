import { HelixRibbonHero, type HelixProject } from "@/components/ui/HelixRibbonHero";
import { PROJECTS, SITE } from "@/data/content";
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
      count={`( ${PROJECTS.length + WORDPRESS_SITES.length} projects )`}
      bio={`${SITE.name} is a software engineer and AI builder creating web platforms, AI systems and automation from Sri Lanka.`}
      // the preloader covers the page for about this long
      introDelay={2.2}
    />
  );
}
