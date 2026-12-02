import { useState } from "react";
import { Icon } from "../shared/components/Icon";

interface SiteHeaderProps {
  savedCount: number;
  savedOnly: boolean;
  onSavedClick: () => void;
  onCreateClick: () => void;
}

export function SiteHeader({
  savedCount,
  savedOnly,
  onSavedClick,
  onCreateClick,
}: SiteHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <header className="site-header">
      <a className="brand" href="#top" aria-label="EventRadar — на головну">
        <span className="brand__mark">
          <Icon name="radar" size={23} />
        </span>
        <span className="brand__word">
          event<span>radar</span>
        </span>
      </a>
      <button
        className="mobile-menu-toggle icon-button"
        type="button"
        aria-label={menuOpen ? "Закрити меню" : "Відкрити меню"}
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen((open) => !open)}
      >
        {menuOpen ? (
          <Icon name="close" />
        ) : (
          <span className="menu-lines">
            <i />
            <i />
            <i />
          </span>
        )}
      </button>
      <nav
        className={`main-nav ${menuOpen ? "main-nav--open" : ""}`}
        aria-label="Головна навігація"
      >
        <a
          className={!savedOnly ? "main-nav__link is-active" : "main-nav__link"}
          href="#events"
          onClick={() => setMenuOpen(false)}
        >
          Події
        </a>
        <button
          className={savedOnly ? "main-nav__link is-active" : "main-nav__link"}
          type="button"
          onClick={() => {
            onSavedClick();
            setMenuOpen(false);
          }}
        >
          Збережене <span className="nav-count">{savedCount}</span>
        </button>
        <a
          className="main-nav__link"
          href="#about"
          onClick={() => setMenuOpen(false)}
        >
          Про нас
        </a>
      </nav>
      <div className="site-header__actions">
        <span className="header-status">
          <span /> Київ · студентська спільнота
        </span>
        <button
          className="button button--dark button--small"
          type="button"
          onClick={() => {
            onCreateClick();
            setMenuOpen(false);
          }}
        >
          <Icon name="plus" size={16} /> Створити подію
        </button>
      </div>
    </header>
  );
}
