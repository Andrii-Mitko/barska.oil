import {
  LayoutGrid,
  LayoutList,
  RectangleVertical,
  type LucideIcon,
} from "lucide-react";
import type { CatalogView } from "@/lib/catalog/catalogView";
import styles from "./ViewSwitcher.module.css";

const OPTIONS: { view: CatalogView; label: string; Icon: LucideIcon }[] = [
  { view: "grid", label: "Плитка", Icon: LayoutGrid },
  { view: "large", label: "Великі картки", Icon: RectangleVertical },
  { view: "list", label: "Список", Icon: LayoutList },
];

interface ViewSwitcherProps {
  value: CatalogView;
  onChange: (view: CatalogView) => void;
}

export default function ViewSwitcher({ value, onChange }: ViewSwitcherProps) {
  return (
    <div className={styles.switcher} role="group" aria-label="Вигляд каталогу">
      {OPTIONS.map(({ view, label, Icon }) => (
        <button
          key={view}
          type="button"
          className={styles.button}
          aria-label={label}
          aria-pressed={view === value}
          title={label}
          onClick={() => onChange(view)}
        >
          <Icon size={20} aria-hidden="true" />
        </button>
      ))}
    </div>
  );
}
