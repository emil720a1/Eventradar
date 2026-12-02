import { Icon } from "../shared/components/Icon";

export function HeroSection({
  eventCount,
  thisWeekCount,
  onCreateClick,
}: {
  eventCount: number;
  thisWeekCount: number;
  onCreateClick: () => void;
}) {
  return (
    <section className="hero-section" aria-labelledby="hero-title">
      <div className="hero-copy">
        <div className="eyebrow">
          <span className="eyebrow__spark">
            <Icon name="sparkles" size={15} />
          </span>{" "}
          Твоя спільнота починається тут
        </div>
        <h1 id="hero-title">
          Не просто події.
          <br />
          <span>Твої люди.</span>
        </h1>
        <p>
          Зустрічай однодумців, знаходь команду та створюй історії, які
          починаються з одного вечора.
        </p>
        <div className="hero-actions">
          <a className="button button--dark" href="#events">
            Знайти подію <Icon name="arrow" size={17} />
          </a>
          <button
            className="button button--light"
            type="button"
            onClick={onCreateClick}
          >
            <Icon name="plus" size={17} /> Запропонувати свою
          </button>
        </div>
        <div className="hero-proof">
          <div className="avatar-stack" aria-hidden="true">
            <span>О</span>
            <span>М</span>
            <span>А</span>
            <span>+</span>
          </div>
          <span>Студенти знаходять одне одного тут</span>
        </div>
      </div>
      <div className="hero-visual" aria-hidden="true">
        <div className="hero-visual__halo" />
        <div className="hero-visual__orb hero-visual__orb--back" />
        <div className="hero-visual__orb hero-visual__orb--front">
          <Icon name="radar" size={74} />
        </div>
        <div className="hero-note hero-note--top">
          <span className="hero-note__icon hero-note__icon--violet">
            <Icon name="sparkles" size={17} />
          </span>
          <span>
            <b>{eventCount} події</b>
            <small>чекають на тебе</small>
          </span>
        </div>
        <div className="hero-note hero-note--bottom">
          <span className="hero-note__icon hero-note__icon--orange">
            <Icon name="users" size={17} />
          </span>
          <span>
            <b>{thisWeekCount} цього тижня</b>
            <small>плануй свій ритм</small>
          </span>
        </div>
        <span className="hero-star hero-star--one">✳</span>
        <span className="hero-star hero-star--two">✦</span>
      </div>
      <div className="hero-index" aria-hidden="true">
        01 / 04
      </div>
    </section>
  );
}
