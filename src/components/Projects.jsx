import { useState } from "react";
import { ArrowRight, Image as ImageIcon } from "lucide-react";
import { usePortfolio } from "../context/PortfolioContext";
import { mediaUrl } from "../lib/api";
import { projectDetails } from "../data/projectDetails";
import { normalizeProject } from "../lib/projects";
import ProjectDetailsModal from "./ProjectDetailsModal";
import Reveal from "./Reveal";

export default function Projects() {
  const { projects: rawProjects, settings } = usePortfolio();
  const heading = settings.projectsHeading || "ai projects";
  const quoteImage = mediaUrl(settings.projectsImage, "/img/camera-mockup.png");
  const galleryExtras = Array.isArray(settings.projectGalleryImages)
    ? settings.projectGalleryImages
    : [];

  // Normalise every project into the canonical shape + merge central details.
  const projects = (Array.isArray(rawProjects) ? rawProjects : []).map((project) =>
    normalizeProject(project, projectDetails),
  );

  // Which project's details modal is open (null = closed).
  const [activeProject, setActiveProject] = useState(null);

  const galleryImages = Array.from(
    new Set([
      ...projects.map((project) => project.image).filter(Boolean),
      ...galleryExtras,
    ]),
  ).slice(0, 8);

  function openProject(project) {
    setActiveProject(project);
  }

  return (
    <section id="projects" className="relative px-6 py-20 sm:py-28">
      <Reveal
        as="h2"
        className="mb-14 text-center font-marker text-6xl text-(--color-ink) sm:text-7xl"
      >
        {heading}
      </Reveal>

      <Reveal className="mx-auto mb-16 flex max-w-4xl flex-col items-center gap-8 sm:flex-row sm:items-center sm:gap-12">
        <img
          alt="Projects section illustration"
          className="w-64 shrink-0 rounded-sm sm:w-72"
          src={quoteImage}
          loading="lazy"
          decoding="async"
        />
        <blockquote className="text-center sm:text-left">
          <p className="font-display text-xl leading-snug tracking-tight text-(--color-ink) sm:text-2xl">
            "{settings.projectQuoteText}"
          </p>
          <cite className="mt-4 block font-marker text-xl text-(--color-accent)">
            — {settings.projectQuoteAuthor}
          </cite>
        </blockquote>
      </Reveal>

      {projects.length ? (
        <div className="pf-projects-grid">
          {projects.map((project, index) => {
            const title = project.title;
            const open = () => openProject(project);
            return (
              <Reveal
                as="article"
                key={project.slug || project.title || index}
                className="film-strip pf-project-card pf-project-card-clickable"
                delay={index * 120}
                role="button"
                tabIndex={0}
                aria-label={`Open ${title} project details`}
                aria-haspopup="dialog"
                onClick={open}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    open();
                  }
                }}
              >
                <div className="pf-project-thumb">
                  {project.image ? (
                    <img
                      alt={title}
                      className="h-full w-full object-cover transition-transform duration-500"
                      src={mediaUrl(project.image)}
                      loading="lazy"
                      decoding="async"
                    />
                  ) : (
                    <div className="pf-project-placeholder">
                      <ImageIcon aria-hidden="true" size={32} />
                      <span>No thumbnail yet</span>
                    </div>
                  )}
                  {project.featured ? (
                    <span className="pf-project-featured">Featured</span>
                  ) : null}
                </div>

                <div className="pf-project-body">
                  <div className="pf-project-heading">
                    <h3 className="font-display text-lg text-(--color-canvas)">{title}</h3>
                    {project.tag ? (
                      <span className="font-marker text-lg text-(--color-canvas)">
                        {project.tag}
                      </span>
                    ) : null}
                  </div>

                  {project.shortDescription ? (
                    <p className="pf-project-desc">{project.shortDescription}</p>
                  ) : null}

                  {project.techStack?.length ? (
                    <div className="pf-project-tech">
                      {project.techStack.map((tech) => (
                        <span key={tech}>{tech}</span>
                      ))}
                    </div>
                  ) : null}

                  {/* Read More — does not break the card click */}
                  <button
                    type="button"
                    className="pf-project-readmore"
                    aria-label={`Read more about ${title}`}
                    onClick={(event) => {
                      event.stopPropagation();
                      open();
                    }}
                    onKeyDown={(event) => {
                      // let the card's keyboard handler ignore button keys
                      event.stopPropagation();
                    }}
                  >
                    Read More
                    <ArrowRight aria-hidden="true" size={15} />
                  </button>
                </div>
              </Reveal>
            );
          })}
        </div>
      ) : (
        <Reveal className="paper-note relative mx-auto max-w-md rounded-sm p-8 text-center">
          <p className="font-marker text-2xl text-(--color-accent)">projects coming soon</p>
          <p className="mt-2 font-body text-sm text-(--color-ink)/70">
            Add your first project from the admin panel to show it here.
          </p>
        </Reveal>
      )}

      {galleryImages.length ? (
        <div className="mx-auto mt-10 flex max-w-4xl gap-3 overflow-x-auto pb-2 [scrollbar-width:thin] sm:justify-center">
          {galleryImages.map((src, index) => (
            <div
              key={`${src}-${index}`}
              className="aspect-square w-16 shrink-0 overflow-hidden rounded-sm border border-(--color-ink)/15 sm:w-20"
            >
              <img
                alt={`Project screenshot ${index + 1}`}
                className="h-full w-full object-cover"
                src={mediaUrl(src)}
                loading="lazy"
                decoding="async"
              />
            </div>
          ))}
        </div>
      ) : null}

      {activeProject ? (
        <ProjectDetailsModal project={activeProject} onClose={() => setActiveProject(null)} />
      ) : null}
    </section>
  );
}
