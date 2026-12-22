"use client";

import {
  useEffect,
  useId,
  useState,
  type ChangeEvent,
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
} from "react";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import styles from "./AsyncCombobox.module.css";

const DEBOUNCE_MS = 300;

interface LoadResult<T> {
  key: string;
  options: T[];
  error: string | null;
}

interface AsyncComboboxProps<T> {
  id: string;
  label: string;
  placeholder?: string;
  selected: T | null;
  onSelect: (item: T | null) => void;
  loadOptions: (query: string, signal: AbortSignal) => Promise<T[]>;
  getKey: (item: T) => string;
  getLabel: (item: T) => string;
  renderOption: (item: T) => ReactNode;
  getDisabledReason?: (item: T) => string | null;
  minQueryLength?: number;
  shortQueryText?: string;
  emptyText: string;
  // Інше місто чи тип пункту — список треба завантажити заново
  sourceKey?: string;
  error?: string;
  disabled?: boolean;
  inputRef?: Ref<HTMLInputElement>;
}

export default function AsyncCombobox<T>({
  id,
  label,
  placeholder,
  selected,
  onSelect,
  loadOptions,
  getKey,
  getLabel,
  renderOption,
  getDisabledReason,
  minQueryLength = 0,
  shortQueryText,
  emptyText,
  sourceKey = "",
  error,
  disabled = false,
  inputRef,
}: AsyncComboboxProps<T>) {
  const listId = useId();
  const errorId = `${id}-error`;

  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [result, setResult] = useState<LoadResult<T>>({
    key: "",
    options: [],
    error: null,
  });

  const trimmedQuery = query.trim();
  const debouncedQuery = useDebouncedValue(trimmedQuery, DEBOUNCE_MS);
  const requestKey = `${sourceKey}|${debouncedQuery}`;
  const isQueryTooShort = trimmedQuery.length < minQueryLength;
  const canSearch =
    isOpen && !disabled && debouncedQuery.length >= minQueryLength;

  useEffect(() => {
    if (!canSearch) return;

    const controller = new AbortController();

    loadOptions(debouncedQuery, controller.signal)
      .then((options) => setResult({ key: requestKey, options, error: null }))
      .catch((loadError: unknown) => {
        if (controller.signal.aborted) return;

        setResult({
          key: requestKey,
          options: [],
          error:
            loadError instanceof Error
              ? loadError.message
              : "Не вдалося завантажити список",
        });
      });

    return () => controller.abort();
  }, [canSearch, debouncedQuery, requestKey, loadOptions]);

  const isResultCurrent = result.key === requestKey;
  const options = isResultCurrent && !isQueryTooShort ? result.options : [];
  const loadError = isResultCurrent ? result.error : null;
  const isLoading =
    isOpen &&
    !isQueryTooShort &&
    (trimmedQuery !== debouncedQuery || !isResultCurrent);

  const activeIndex = options.findIndex((item) => getKey(item) === activeKey);
  const optionId = (index: number) => `${listId}-option-${index}`;
  const isOptionDisabled = (item: T) => Boolean(getDisabledReason?.(item));

  let statusText: string | null = null;

  if (isOpen) {
    if (isQueryTooShort) statusText = shortQueryText ?? null;
    else if (isLoading) statusText = "Шукаємо…";
    else if (loadError) statusText = loadError;
    else if (options.length === 0) statusText = emptyText;
  }

  const close = () => {
    setIsOpen(false);
    setActiveKey(null);
  };

  const selectItem = (item: T) => {
    if (isOptionDisabled(item)) return;

    onSelect(item);
    setQuery("");
    close();
  };

  const moveActive = (step: 1 | -1) => {
    if (options.length === 0) return;

    let index =
      activeIndex === -1 ? (step === 1 ? -1 : 0) : activeIndex;

    for (let attempt = 0; attempt < options.length; attempt += 1) {
      index = (index + step + options.length) % options.length;

      if (!isOptionDisabled(options[index])) {
        setActiveKey(getKey(options[index]));
        document
          .getElementById(optionId(index))
          ?.scrollIntoView({ block: "nearest" });
        return;
      }
    }
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (selected) onSelect(null);

    setQuery(event.target.value);
    setIsOpen(true);
    setActiveKey(null);
  };

  const handleFocus = (event: FocusEvent<HTMLInputElement>) => {
    setIsOpen(true);
    // Обране значення виділяємо: почав друкувати — і воно замінилось
    event.target.select();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        if (isOpen) moveActive(1);
        else setIsOpen(true);
        break;
      case "ArrowUp":
        event.preventDefault();
        moveActive(-1);
        break;
      case "Enter":
        // Поки список відкритий, Enter обирає пункт, а не відправляє форму
        if (isOpen) {
          event.preventDefault();
          if (activeIndex >= 0) selectItem(options[activeIndex]);
        }
        break;
      case "Escape":
        if (isOpen) {
          event.preventDefault();
          close();
        }
        break;
    }
  };

  const inputValue = selected ? getLabel(selected) : query;
  const hasDropdown = isOpen && (statusText !== null || options.length > 0);

  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>

      <div className={styles.control}>
        <input
          id={id}
          className={error ? `${styles.input} ${styles.inputInvalid}` : styles.input}
          type="text"
          role="combobox"
          autoComplete="off"
          spellCheck={false}
          aria-autocomplete="list"
          aria-expanded={hasDropdown}
          aria-controls={listId}
          aria-activedescendant={
            activeIndex >= 0 ? optionId(activeIndex) : undefined
          }
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          placeholder={placeholder}
          ref={inputRef}
          disabled={disabled}
          value={inputValue}
          onChange={handleChange}
          onFocus={handleFocus}
          onBlur={close}
          onKeyDown={handleKeyDown}
        />

        <div className={hasDropdown ? styles.dropdown : styles.dropdownHidden}>
          <p
            className={loadError ? styles.statusError : styles.status}
            role="status"
          >
            {statusText}
          </p>

          <ul
            id={listId}
            className={styles.list}
            role="listbox"
            aria-label={label}
            hidden={options.length === 0}
          >
            {options.map((item, index) => {
              const disabledReason = getDisabledReason?.(item) ?? null;
              const optionClassName = [
                styles.option,
                index === activeIndex ? styles.optionActive : "",
                disabledReason ? styles.optionDisabled : "",
              ]
                .filter(Boolean)
                .join(" ");

              return (
                <li
                  key={getKey(item)}
                  id={optionId(index)}
                  className={optionClassName}
                  role="option"
                  aria-selected={index === activeIndex}
                  aria-disabled={Boolean(disabledReason)}
                  // Не даємо полю втратити фокус до кліку по пункту
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => selectItem(item)}
                >
                  {renderOption(item)}
                  {disabledReason && (
                    <span className={styles.optionReason}>
                      {disabledReason}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      {error && (
        <span id={errorId} className={styles.error}>
          {error}
        </span>
      )}
    </div>
  );
}
