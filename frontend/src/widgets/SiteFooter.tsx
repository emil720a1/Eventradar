import { Icon } from "../shared/components/Icon";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <a className="brand brand--footer" href="#top">
        <span className="brand__mark">
          <Icon name="radar" size={19} />
        </span>
        <span className="brand__word">
          event<span>radar</span>
        </span>
      </a>
      <span>Зустрічайся. Створюй. Будь поруч.</span>
      <span>© {new Date().getFullYear()} EventRadar</span>
    </footer>
  );
}
