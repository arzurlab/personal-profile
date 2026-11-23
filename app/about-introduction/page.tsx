/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ArrowUpRight, CircleHelp, FolderGit2, Rocket, Handshake, Layers, MessageCircle, Sparkles, Wrench } from "lucide-react";
import { publicProfile } from "@/lib/data";
import { AvailabilityBadge, portfolioUrl, SetupSpecs } from "@/components/about-card";
import { AVAILABILITY } from "@/lib/profile-features";
import { BioBackdrop, sceneProps } from "@/components/bio-scene";
import { VisitorTracker } from "@/components/visitor-tracker";
import { iconForUrl } from "@/components/link-icons";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  try {
    const profile = await publicProfile();
    return { title: `About · ${profile.displayName}`, description: profile.seoDescription };
  } catch {
    return { title: "About" };
  }
}

/**
 * The "more about me" page. It deliberately skips what the main card already
 * shows (bio, links, presence, music) and only renders the longer content.
 */
export default async function AboutIntroductionPage() {
  const profile = await publicProfile();
  if (!profile.features.aboutPage) redirect("/");
  const { about, aboutDetails: details } = profile;

  const portfolio = portfolioUrl(about, profile.socialLinks);
  const contact =
    details.contactUrl ||
    profile.socialLinks.find((link) => /discord/i.test(link.url))?.url ||
    null;
  const subtitle = about.enabled
    ? [about.role, about.team && `Freelance with ${about.team}`].filter(Boolean).join(" · ")
    : profile.status;

  const story = details.showStory && details.story?.trim();
  const services = details.showServices ? details.services ?? [] : [];
  const stack = details.showStack ? details.stack ?? [] : [];
  const currently = details.showCurrently ? details.currently ?? [] : [];
  const projects = details.showProjects ? details.projects ?? [] : [];
  const process = details.showProcess ? details.process ?? [] : [];
  const status = about.availability ?? "open";
  const faq = details.showFaq ? details.faq ?? [] : [];
  const contactLinks = details.contactLinks ?? [];
  const workWithMe = details.showWorkWithMe && (portfolio || contact || contactLinks.length > 0);

  return (
    <main {...sceneProps(profile)}>
      <BioBackdrop bannerUrl={profile.bannerUrl} />
      <VisitorTracker analyticsEnabled={profile.analyticsEnabled} />

      <div className="bio-stage is-entered is-wide">
        <Link href="/" className="bio-back">
          <ArrowLeft size={15} /> Back to profile
        </Link>

        <header className="bio-about-hero">
          <div className="bio-avatar is-small">
            {profile.avatarUrl ? (
              <img src={profile.avatarUrl} alt="" />
            ) : (
              <span>{profile.displayName.slice(0, 1).toUpperCase()}</span>
            )}
          </div>
          <div>
            <p className="bio-kicker">More about</p>
            <h1 className="bio-name">{(about.enabled && about.nickname) || profile.displayName}</h1>
            {subtitle && <p className="bio-subtitle">{subtitle}</p>}
          </div>
        </header>

        {story && (
          <section className="bio-panel">
            <h2 className="bio-panel-title">My story</h2>
            <p className="bio-story">{story}</p>
          </section>
        )}

        {projects.length > 0 && (
          <section className="bio-panel">
            <h2 className="bio-panel-title">
              <FolderGit2 size={13} /> Selected projects
            </h2>
            <div className="bio-projects">
              {projects.map((project) => {
                const body = (
                  <>
                    <strong>
                      {project.title}
                      {project.url && <ArrowUpRight size={15} />}
                    </strong>
                    {project.description && <p>{project.description}</p>}
                    {project.tags && project.tags.length > 0 && (
                      <ul className="bio-chips">
                        {project.tags.map((tag) => (
                          <li key={tag}>{tag}</li>
                        ))}
                      </ul>
                    )}
                  </>
                );
                return project.url ? (
                  <a key={project.id} className="bio-project" href={project.url} target="_blank" rel="noopener noreferrer">
                    {body}
                  </a>
                ) : (
                  <div key={project.id} className="bio-project">
                    {body}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {(services.length > 0 || stack.length > 0) && (
          <div className="bio-about-grid">
            {services.length > 0 && (
              <section className="bio-panel">
                <h2 className="bio-panel-title">
                  <Wrench size={13} /> What I do
                </h2>
                <ul className="bio-checklist">
                  {services.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </section>
            )}
            {stack.length > 0 && (
              <section className="bio-panel">
                <h2 className="bio-panel-title">
                  <Layers size={13} /> Stack & tools
                </h2>
                <ul className="bio-chips">
                  {stack.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}

        {currently.length > 0 && (
          <section className="bio-panel">
            <h2 className="bio-panel-title">
              <Sparkles size={13} /> Right now
            </h2>
            <ul className="bio-checklist is-dots">
              {currently.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
        )}

        {process.length > 0 && (
          <section className="bio-panel">
            <h2 className="bio-panel-title">
              <Handshake size={13} /> How I work
            </h2>
            <ol className="bio-steps">
              {process.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </section>
        )}

        {profile.showSetupOnAbout && <SetupSpecs groups={profile.setupGroups} />}

        {faq.length > 0 && (
          <section className="bio-panel">
            <h2 className="bio-panel-title">
              <CircleHelp size={13} /> FAQ
            </h2>
            <div className="bio-faq">
              {faq.map((item) => (
                <details key={item.question}>
                  <summary>{item.question}</summary>
                  <p>{item.answer}</p>
                </details>
              ))}
            </div>
          </section>
        )}

        {workWithMe && (
          <section className="bio-panel bio-cta">
            <div>
              <h2 className="bio-panel-title">
                <Rocket size={13} /> Work with me
              </h2>
              {about.enabled && about.availableForWork && <AvailabilityBadge about={about} />}
              <p>
                {about.enabled && about.availableForWork
                  ? AVAILABILITY[status].pitch
                  : "Want to see more or say hi? Start here."}
              </p>
            </div>
            <div className="bio-cta-actions">
              {portfolio && (
                <a className="bio-pill-link" href={portfolio} target="_blank" rel="noopener noreferrer">
                  Portfolio <ArrowUpRight size={14} />
                </a>
              )}
              {contact && (
                <a className="bio-pill-link is-ghost" href={contact} target="_blank" rel="noopener noreferrer">
                  <MessageCircle size={14} /> Contact
                </a>
              )}
              {contactLinks.map((link) => {
                const Icon = iconForUrl(link.url);
                return (
                  <a
                    key={link.url}
                    className="bio-pill-link is-ghost"
                    href={link.url}
                    target={link.url.startsWith("mailto:") ? undefined : "_blank"}
                    rel="noopener noreferrer"
                  >
                    <Icon size={14} /> {link.label}
                  </a>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
