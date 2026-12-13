"use client";

import { useId, useRef, useState, type Ref } from "react";
import { suggestionsFor, type Suggestion } from "@/lib/suggestions";

type Props = {
  name: string;
  label: string;
  placeholder: string;
  options: Suggestion[];
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  onAdd?: (name: string) => void;
  error?: string;
  ref?: Ref<HTMLInputElement>;
};

export function ParticipantInput({
  label,
  name,
  placeholder,
  options,
  value,
  onChange,
  onBlur,
  onAdd,
  error,
  ref,
}: Props) {
  const id = useId();
  const listId = id + "-options";
  const list = useRef<HTMLUListElement>(null);
  const [typing, setTyping] = useState(false);
  const [active, setActive] = useState(-1);
  const matches = typing ? suggestionsFor(options, value) : [];
  const open = matches.length > 0;

  function close() {
    setTyping(false);
    setActive(-1);
  }

  function choose(text: string) {
    if (onAdd) onAdd(text);
    else onChange(text);
    close();
  }

  return (
    <div className="min-w-0 flex-1 text-sm">
      <label className="mb-1.5 block font-medium" htmlFor={id}>
        {label}
      </label>
      <div className="relative">
        <input
          ref={ref}
          id={id}
          name={name}
          type="text"
          className="field"
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          aria-controls={open ? listId : undefined}
          aria-activedescendant={open && active >= 0 ? listId + "-" + active : undefined}
          aria-invalid={!!error}
          aria-describedby={error ? id + "-error" : undefined}
          autoComplete="off"
          placeholder={placeholder}
          maxLength={300}
          value={value}
          onChange={(event) => {
            onChange(event.currentTarget.value);
            setTyping(true);
            setActive(-1);
          }}
          onBlur={() => {
            close();
            onBlur?.();
          }}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === "Escape") {
              if (open) event.preventDefault();
              close();
            } else if (event.key === "Enter") {
              event.preventDefault();
              if (open && matches[active]) choose(matches[active].name);
              else choose(value);
            } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              const count = open ? matches.length : suggestionsFor(options, value).length;
              if (!count) return;
              event.preventDefault();
              const next =
                event.key === "ArrowDown"
                  ? (active + 1) % count
                  : active <= 0
                    ? count - 1
                    : active - 1;
              setTyping(true);
              setActive(next);
              requestAnimationFrame(() =>
                list.current?.children[next]?.scrollIntoView({ block: "nearest" }),
              );
            }
          }}
        />
        {open && (
          <ul
            ref={list}
            id={listId}
            role="listbox"
            aria-label={label}
            className="absolute inset-x-0 top-full z-30 mt-1 max-h-60 overflow-auto overscroll-contain rounded-xl border border-border-subtle bg-white p-1 shadow-lg"
          >
            {matches.map((option, index) => (
              <li
                key={option.name}
                id={listId + "-" + index}
                role="option"
                aria-selected={active === index}
                className="cursor-pointer rounded-lg px-3 py-2 wrap-anywhere hover:bg-background aria-selected:bg-blue-50"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(option.name)}
              >
                <span className="block font-medium">{option.name}</span>
                {option.position && (
                  <span className="block text-xs text-muted">{option.position}</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
      {error && (
        <p id={id + "-error"} role="alert" className="mt-1 text-xs text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
