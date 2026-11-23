import { ArrowUpRight, BriefcaseBusiness, Coffee, Cpu, Laptop } from "lucide-react";
import type { AboutInfo } from "@/lib/validation";
import { AVAILABILITY, type SpecRow } from "@/lib/profile-features";
import { LocalTime } from "@/components/local-time";

type SocialLink = { label: string; url: string };

/** Portfolio URL from the About settings, else a social link labelled "portfolio". */
export function portfolioUrl(about: AboutInfo, links: SocialLink[]) {
  return about.portfolioUrl || links.find((link) => /portfolio/i.test(link.label))?.url || null;
}

export function AvailabilityBadge({ about }: { about: AboutInfo }) {
  const status = about.availability ?? "open";
  return (
    <span className={`bio-badge is-${status}`}>
      <i aria-hidden="true" /> {AVAILABILITY[status].label}
    </span>
  );
}

export function AboutCard({
  about,
  links,
  showLocalTime = false,
}: {
  about: AboutInfo;
  links: SocialLink[];
  showLocalTime?: boolean;
}) {
  const portfolio = portfolioUrl(about, links);
  const heading = [about.nickname, about.role].filter(Boolean).join(" · ");
  if (!heading && !about.team && !about.tagline && !portfolio) return null;

  return (
    <section className="bio-about" aria-label="About me">
      {heading && <p className="bio-about-heading">{heading}</p>}
      {about.team && (
        <p className="bio-about-line">
          <BriefcaseBusiness size={14} />
          <span>
            Freelance with <strong>{about.team}</strong>
          </span>
        </p>
      )}
      {about.tagline && (
        <p className="bio-about-line is-muted">
          <Coffee size={14} />
          <span>{about.tagline}</span>
        </p>
      )}
      {showLocalTime && about.timezone && (
        <LocalTime timeZone={about.timezone} replyTime={about.replyTime} />
      )}
      {(about.availableForWork || portfolio) && (
        <div className="bio-about-actions">
          {about.availableForWork && <AvailabilityBadge about={about} />}
          {portfolio && (
            <a className="bio-pill-link" href={portfolio} target="_blank" rel="noopener noreferrer">
              Portfolio <ArrowUpRight size={14} />
            </a>
          )}
        </div>
      )}
    </section>
  );
}

export function SetupSpecs({ groups }: { groups: { title: string; rows: SpecRow[] }[] }) {
  if (!groups.length) return null;
  return (
    <section className="bio-panel" aria-label="My setup">
      <h2 className="bio-panel-title">My setup</h2>
      <div className="bio-setup-groups">
        {groups.map((group) => (
          <div key={group.title}>
            <p className="bio-setup-title">
              {group.title === "Laptop" ? <Laptop size={14} /> : <Cpu size={14} />}
              {group.title}
            </p>
            <dl className="bio-setup-list">
              {group.rows.map((row) => (
                <div key={row.label}>
                  <dt>{row.label}</dt>
                  <dd>{row.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
    </section>
  );
}
