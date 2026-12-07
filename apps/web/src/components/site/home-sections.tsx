import Link from "next/link";
import type { CSSProperties } from "react";
import { hasFormat } from "@/lib/brand";
import { imageSrcSet, sizedImage } from "@/lib/image-url";
import {
  accentStyle,
  courseFormats,
  formatMoney,
  modalityById,
  siteModalities,
  weekSchedule,
} from "@/lib/institution";
import { discountFor, priceFor } from "@/lib/pricing";
import type { Category, Course, Review, SiteContent } from "@/lib/types";
import {
  IconArrow,
  IconClock,
  IconFacebook,
  IconGmail,
  IconInstagram,
  IconPhone,
  IconPin,
  IconStar,
  IconWhatsApp,
} from "../icons";
import { LiceoMapLoader } from "./liceo-map-loader";
import { MarqueePause } from "./marquee-pause";

export function CatalogSection({ content, courses }: { content: SiteContent; courses: Course[] }) {
  const counts = new Map(siteModalities.map((item) => [item.id, 0]));
  for (const course of courses) {
    for (const format of courseFormats(course)) counts.set(format, (counts.get(format) ?? 0) + 1);
  }
  const { contact } = content;
  // A lone format (single-brand deploy) lists its areas as links, so the card cannot be one big link.
  const single = siteModalities.length === 1;

  return (
    <section id="catalogo" className="home-catalog snap-section" aria-label="Formatos de cursado">
      <div className="section-wrap">
        <div className="format-rail" data-count={siteModalities.length} data-reveal-stagger>
          {siteModalities.map((item) => {
            const count = counts.get(item.id) ?? 0;
            const points = single ? [] : (content.catalogCopy?.[item.id]?.points ?? []);
            const areas = single
              ? content.categories.filter((category) =>
                  (category.modes ?? ["presencial"]).includes(item.id),
                )
              : [];
            const href = `/cursos?modalidad=${item.id}`;
            const open = (
              <>
                Abrir catálogo <IconArrow />
              </>
            );
            const body = (
              <>
                {item.id === "presencial" ? (
                  <span className="modality-seal">
                    <span className="modality-seal-mark" aria-hidden="true">
                      <img src="/logo.webp" alt="" width="360" height="251" />
                    </span>
                    <span>
                      <small>En el</small>
                      <b>Liceo Laprida</b>
                    </span>
                  </span>
                ) : (
                  <span className="format-lockup">
                    <img
                      className="format-logo"
                      src="/red-cima-logo.png"
                      alt="Red Cima"
                      width={491}
                      height={192}
                    />
                  </span>
                )}
                <span className="format-copy">
                  <strong>{item.name}</strong>
                  <small>{content.catalogCopy?.[item.id]?.detail || item.detail}</small>
                  <span className="format-net">
                    {item.id === "presencial"
                      ? `${contact.address}, ${contact.locality}`
                      : "Formatos digitales de Red Cima"}
                  </span>
                </span>
                {points.length ? (
                  <ul className="format-points">
                    {points.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                ) : null}
                {areas.length ? (
                  <span className="format-areas">
                    <span className="format-areas-label">Áreas</span>
                    <span className="format-areas-list">
                      {areas.map((category) => (
                        <Link key={category.id} href={`${href}&area=${category.id}`}>
                          {category.name}
                        </Link>
                      ))}
                    </span>
                  </span>
                ) : null}
                <span className="format-foot">
                  <em>
                    {count} {count === 1 ? "curso" : "cursos"}
                  </em>
                  {single ? (
                    <Link className="format-open format-open-stretch" href={href}>
                      {open}
                    </Link>
                  ) : (
                    <span className="format-open">{open}</span>
                  )}
                </span>
              </>
            );
            const className = `format-card format-${item.id}`;
            return single ? (
              <div key={item.id} className={className} data-reveal>
                {body}
              </div>
            ) : (
              <Link key={item.id} className={className} href={href} data-reveal>
                {body}
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

const offerDate = new Intl.DateTimeFormat("es-AR", {
  day: "numeric",
  month: "short",
  timeZone: "America/Argentina/Buenos_Aires",
});

function formatOfferDate(date: string | undefined) {
  if (!date) return "a confirmar";
  const parsed = new Date(`${date}T12:00:00-03:00`);
  if (Number.isNaN(parsed.getTime())) return "a confirmar";
  return offerDate.format(parsed).replace(".", "");
}

type OfferItem =
  | (Course & {
      kind: "course";
      offerId: string;
      start: string;
      deadline: string;
      offerPrice: number;
    })
  | (SiteContent["offers"]["group"] & { kind: "benefit"; offerId: string });

function OfferCard({ offer, category }: { offer: OfferItem; category?: Category }) {
  const href =
    offer.kind === "benefit"
      ? "/inscripcion?promo=grupo3"
      : `/inscripcion?curso=${offer.id}&oferta=1`;
  const style = category ? (accentStyle(category.color) as CSSProperties) : undefined;

  return (
    <article className={`offer-card offer-card-${offer.kind}`} style={style}>
      <div className="offer-media">
        <img
          src={sizedImage(offer.image, 800)}
          srcSet={imageSrcSet(offer.image, [480, 800])}
          sizes="(max-width: 560px) 82vw, 370px"
          alt=""
          width="1400"
          height="900"
          loading="lazy"
        />
      </div>
      <div className="offer-body">
        {category ? (
          <p className="offer-category">{category.name}</p>
        ) : (
          <p className="offer-category offer-category-empty" aria-hidden="true">
            Categoría
          </p>
        )}
        <h3>{offer.title}</h3>
        <div className="offer-price">
          {offer.kind === "course" ? (
            <del>Antes {formatMoney(offer.cuota)}</del>
          ) : (
            <span className="offer-price-gap" aria-hidden="true" />
          )}
          <strong>{offer.kind === "course" ? formatMoney(offer.offerPrice) : offer.value}</strong>
          <span>{offer.kind === "course" ? "por mes" : offer.valueNote}</span>
        </div>
        <p className="offer-when">
          {offer.kind === "course" ? (
            <>
              Inicio <time dateTime={offer.start}>{formatOfferDate(offer.start)}</time>
              {" · "}
              Vigente hasta <time dateTime={offer.deadline}>{formatOfferDate(offer.deadline)}</time>
            </>
          ) : (
            <>
              Vigente hasta <time dateTime={offer.deadline}>{formatOfferDate(offer.deadline)}</time>
              {" · "}3 personas
            </>
          )}
        </p>
        <Link className="btn btn-enroll btn-full" href={href}>
          Inscribirme
        </Link>
      </div>
    </article>
  );
}

export function OffersSection({ content, courses }: { content: SiteContent; courses: Course[] }) {
  const categoryById = new Map(content.categories.map((category) => [category.id, category]));
  const courseOffers: OfferItem[] = (content.offers?.courses ?? []).flatMap((offer) => {
    const course = courses.find((item) => item.id === offer.id);
    if (!course) return [];
    return [
      {
        ...course,
        kind: "course" as const,
        offerId: offer.id,
        start: offer.start,
        deadline: offer.deadline,
        offerPrice: priceFor(course, discountFor(course, content.offers, "oferta")).monthly,
      },
    ];
  });
  const group: OfferItem = { ...content.offers.group, kind: "benefit", offerId: "grupo" };
  const offers =
    courseOffers.length < 2
      ? [...courseOffers, group]
      : [courseOffers[0], courseOffers[1], group, ...courseOffers.slice(2)];
  const categoryOf = (offer: OfferItem) =>
    offer.kind === "course" ? categoryById.get(offer.category) : undefined;

  return (
    <section id="ofertas" className="home-offers snap-section">
      <div className="section-wrap offers-shell">
        <header className="offers-head" data-reveal>
          <h2>{content.offers.title}</h2>
        </header>

        <div className="offer-marquee" id="ofertas-carrusel" data-reveal>
          <section
            className="offer-track"
            aria-roledescription="carrusel"
            aria-label="Beneficios y promociones vigentes"
          >
            <div className="offer-group">
              {offers.map((offer) => (
                <OfferCard key={offer.offerId} offer={offer} category={categoryOf(offer)} />
              ))}
            </div>
            <div className="offer-group" aria-hidden="true" inert>
              {offers.map((offer) => (
                <OfferCard
                  key={`copia-${offer.offerId}`}
                  offer={offer}
                  category={categoryOf(offer)}
                />
              ))}
            </div>
          </section>
        </div>
        <MarqueePause target="ofertas-carrusel" label="el carrusel de ofertas" />
      </div>
    </section>
  );
}

function Stars({ value, className = "stars" }: { value: number; className?: string }) {
  const label = Number.isInteger(value)
    ? `${value} de 5 estrellas`
    : `${value.toLocaleString("es-AR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} de 5 estrellas`;

  return (
    <span className={className} role="img" aria-label={label}>
      {[0, 1, 2, 3, 4].map((index) => (
        <IconStar key={index} amount={Math.min(1, Math.max(0, value - index))} />
      ))}
    </span>
  );
}

function ReviewCard({ item }: { item: Review }) {
  return (
    <blockquote className={item.featured ? "review-card review-featured" : "review-card"}>
      <Stars value={item.rating} />
      <p>“{item.quote}”</p>
      <footer>
        <strong>{item.name}</strong>
        <small>
          {item.course} · {item.date}
        </small>
      </footer>
    </blockquote>
  );
}

export function StudentsSection({ reviews }: { reviews: SiteContent["reviews"] }) {
  const score = Number(reviews.average || 0).toLocaleString("es-AR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });

  return (
    <section id="alumnos" className="review-band" aria-labelledby="resenas-title">
      <div className="review-band-inner">
        <header className="review-band-label" data-reveal>
          <h3 id="resenas-title">Reseñas</h3>
          <div className="review-score">
            <strong className="review-score-value">{score}</strong>
            <Stars value={reviews.average} className="stars review-score-stars" />
            <p className="review-score-meta">de 5 · {reviews.count} opiniones</p>
          </div>
          <MarqueePause target="resenas-carrusel" label="el carrusel de reseñas" />
        </header>

        <div className="review-marquee" id="resenas-carrusel" data-reveal>
          <div className="review-track">
            <div className="review-group">
              {reviews.items.map((item, index) => (
                <ReviewCard key={`${item.name}-${index}`} item={item} />
              ))}
            </div>
            <div className="review-group" aria-hidden="true">
              {reviews.items.map((item, index) => (
                <ReviewCard key={`duplicate-${item.name}-${index}`} item={item} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function InstitutionSection({ content }: { content: SiteContent }) {
  const { story, contact } = content;
  const founded = Number.parseInt(story.milestones.find((item) => item.dateTime)?.year ?? "", 10);
  const years = Number.isFinite(founded) ? new Date().getFullYear() - founded : 0;

  return (
    <section
      id="institucion"
      className="home-institution snap-section"
      aria-labelledby="institucion-title"
    >
      <div className="section-wrap institution-layout">
        <div className="institution-top">
          <header className="institution-intro" data-reveal>
            <p className="section-kicker">La institución</p>
            <h2 id="institucion-title">{story.title}</h2>
            <p>{story.lead}</p>
          </header>

          <figure className={story.facade ? "sede-card sede-card-photo" : "sede-card"} data-reveal>
            {story.facade ? (
              <img
                src={story.facade}
                alt={story.facadeAlt || "Fachada del Liceo Profesional Laprida"}
                loading="lazy"
              />
            ) : null}
            <figcaption>
              {years > 0 ? (
                <span className="sede-since">
                  {years} años
                  <small>enseñando oficios en San Juan</small>
                </span>
              ) : null}
              <strong>{contact.legalName}</strong>
              <span>
                {contact.address}, {contact.locality}
              </span>
              <a href="#contacto" className="sede-link">
                Cómo llegar <IconArrow />
              </a>
            </figcaption>
          </figure>
        </div>

        <ol
          className="history-rail"
          aria-label="Trayectoria del Liceo Profesional Laprida"
          data-reveal
          data-reveal-stagger
        >
          {story.milestones.map((item) => (
            <li key={`${item.year}-${item.title}`} data-reveal>
              {item.dateTime ? (
                <time dateTime={item.dateTime}>{item.year}</time>
              ) : (
                <span className="history-now">{item.year}</span>
              )}
              <strong>{item.title}</strong>
              <p>{item.text}</p>
            </li>
          ))}
        </ol>

        <div className="institution-pillars" data-reveal-stagger>
          <article className="pillar" data-reveal>
            <span className="pillar-index" aria-hidden="true">
              01
            </span>
            <h3>{story.purposeTitle}</h3>
            <p>{story.purpose}</p>
          </article>
          <article className="pillar pillar-dark" data-reveal>
            <span className="pillar-index" aria-hidden="true">
              02
            </span>
            <h3>{story.visionTitle}</h3>
            <p>{story.vision}</p>
          </article>
        </div>
      </div>
    </section>
  );
}

export function ContactSection({ content }: { content: SiteContent }) {
  const { contact, brand } = content;
  const schedule = weekSchedule(contact.hours);
  const digital = siteModalities.filter((item) => item.id !== "presencial");
  const liceo = hasFormat("presencial");
  // Single-brand Laprida: the map becomes a full-bleed backdrop behind a floating info card.
  const mapBackdrop = liceo && digital.length === 0;
  const map = (
    <LiceoMapLoader
      name={contact.legalName}
      address={contact.address}
      avoid={mapBackdrop ? ".contact-liceo" : undefined}
    />
  );

  return (
    <section id="contacto" className="home-contact snap-section" aria-label="Ubicación y contacto">
      <div className="contact-halves" data-count={(liceo ? 1 : 0) + (digital.length ? 1 : 0)}>
        {liceo ? (
          <article className="contact-liceo" aria-labelledby="contacto-liceo" data-reveal>
            <div className="contact-liceo-brand">
              <span className="contact-liceo-logo">
                <img src="/logo.webp" alt="" width="360" height="251" loading="lazy" />
              </span>
              <div>
                <small>Sede presencial</small>
                <h2 id="contacto-liceo">{contact.name}</h2>
              </div>
            </div>

            <div className="contact-liceo-main">
              <div className="contact-facts">
                <p className="contact-line">
                  <IconPin />
                  <span>
                    {contact.legalName}
                    <br />
                    {contact.address}
                    <br />
                    {contact.postal} {contact.locality}
                  </span>
                </p>
                <p className="contact-line">
                  <IconClock />
                  <span className="contact-hours">
                    {schedule.map((item) => (
                      <span key={item.label}>
                        <em>{item.label}</em> {item.value}
                      </span>
                    ))}
                  </span>
                </p>
                <p className="contact-line">
                  <IconPhone />
                  <a href={`tel:+${contact.phoneRaw}`}>{contact.phone}</a>
                </p>

                <div className="contact-actions">
                  <a
                    className="contact-whatsapp"
                    href={contact.whatsapp}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <IconWhatsApp />
                    <span>
                      <strong>WhatsApp</strong>
                      <small>Consultas directas</small>
                    </span>
                  </a>
                  <a className="contact-mail" href={`mailto:${contact.email}`}>
                    <IconGmail />
                    <span>
                      <strong>Correo</strong>
                      <small>{contact.email}</small>
                    </span>
                  </a>
                  <a
                    className="contact-instagram"
                    href={contact.instagram}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <IconInstagram />
                    <span>
                      <strong>Instagram</strong>
                      <small>{contact.instagramHandle}</small>
                    </span>
                  </a>
                  <a
                    className="contact-facebook"
                    href={contact.facebook}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <IconFacebook />
                    <span>
                      <strong>Facebook</strong>
                      <small>Liceo Laprida</small>
                    </span>
                  </a>
                </div>
              </div>

              {mapBackdrop ? null : <div className="contact-map">{map}</div>}
            </div>
          </article>
        ) : null}

        {mapBackdrop ? <div className="contact-map contact-map-bleed">{map}</div> : null}

        {digital.length ? (
          <article className="contact-red" aria-labelledby="contacto-red" data-reveal>
            <div className="contact-red-main">
              <div className="contact-red-lockup">
                <h2 id="contacto-red">
                  <img
                    className="contact-red-logo"
                    src="/red-cima-logo.png"
                    alt="Red Cima"
                    width={491}
                    height={192}
                  />
                </h2>
              </div>
              <p className="contact-red-lead">{brand.tagline}</p>
              {!liceo ? (
                <>
                  {contact.whatsapp ? (
                    <a
                      className="contact-red-cta"
                      href={contact.whatsapp}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <IconWhatsApp />
                      <span>
                        <strong>Escribinos por WhatsApp</strong>
                        <small>Consultas directas</small>
                      </span>
                    </a>
                  ) : null}
                  {contact.email || contact.instagram || contact.facebook ? (
                    <div className="contact-red-social">
                      {contact.email ? (
                        <a href={`mailto:${contact.email}`} aria-label="Correo" title="Correo">
                          <IconGmail />
                        </a>
                      ) : null}
                      {contact.instagram ? (
                        <a
                          href={contact.instagram}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="Instagram"
                          title="Instagram"
                        >
                          <IconInstagram />
                        </a>
                      ) : null}
                      {contact.facebook ? (
                        <a
                          href={contact.facebook}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="Facebook"
                          title="Facebook"
                        >
                          <IconFacebook />
                        </a>
                      ) : null}
                    </div>
                  ) : null}
                  <div className="contact-red-hours">
                    <IconClock />
                    <div>
                      <strong>Horario de atención</strong>
                      <p className="contact-hours">
                        {schedule.map((item) => (
                          <span key={item.label}>
                            <em>{item.label}</em> {item.value}
                          </span>
                        ))}
                      </p>
                    </div>
                  </div>
                </>
              ) : null}
              <p className="contact-red-note">
                La cursada digital no tiene sede. El material está en el campus.
              </p>
            </div>

            <div className="contact-red-side">
              <div className="contact-red-steps">
                <h3>Cómo empezar</h3>
                <ol>
                  <li>
                    <strong>Inscribite online</strong>
                    <span>Elegí tu curso y completá la inscripción desde la web.</span>
                  </li>
                  <li>
                    <strong>Recibí tu acceso al campus</strong>
                    <span>Te enviamos usuario y contraseña para entrar al campus virtual.</span>
                  </li>
                  <li>
                    <strong>Cursá a tu ritmo</strong>
                    <span>
                      Material disponible en el campus y, en híbridos, clases en vivo por Zoom.
                    </span>
                  </li>
                </ol>
              </div>
              <div className="contact-red-formats">
                {digital.map((item) => {
                  const points = content.catalogCopy?.[item.id]?.points ?? [];
                  return (
                    <div key={item.id} className={`contact-red-format contact-red-${item.id}`}>
                      <strong>{item.name}</strong>
                      <p>{content.catalogCopy?.[item.id]?.detail || item.detail}</p>
                      {points.length ? (
                        <ul className="format-points">
                          {points.map((point) => (
                            <li key={point}>{point}</li>
                          ))}
                        </ul>
                      ) : null}
                      <Link href={`/cursos?modalidad=${item.id}`}>
                        Ver cursos {item.name.toLocaleLowerCase("es")} <IconArrow />
                      </Link>
                    </div>
                  );
                })}
              </div>
            </div>
          </article>
        ) : null}
      </div>
    </section>
  );
}

export { modalityById };
