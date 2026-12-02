import { Icon } from "../shared/components/Icon";

export function CommunityBanner({
  onCreateClick,
}: {
  onCreateClick: () => void;
}) {
  return (
    <section className="community-banner" id="about">
      <div className="community-banner__mark">
        <Icon name="users" size={27} />
      </div>
      <div className="community-banner__copy">
        <span className="section-kicker">Знайомства без алгоритмів</span>
        <h2>
          Ідеї стають більшими,
          <br />
          коли робити їх разом.
        </h2>
        <p>Створи подію для своєї спільноти — і дозволь іншим долучитися.</p>
      </div>
      <button
        className="button button--light"
        type="button"
        onClick={onCreateClick}
      >
        Створити подію <Icon name="arrow" size={17} />
      </button>
      <span className="community-banner__decoration" aria-hidden="true">
        ✳
      </span>
    </section>
  );
}
