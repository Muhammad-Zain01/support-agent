"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Search } from "lucide-react";

export type Command = {
  id: string;
  label: string;
  group: string;
  icon: ReactNode;
  /** Quiet text after the label. It is searched too. */
  detail?: string;
  /** Only listed once something has been typed. */
  searchOnly?: boolean;
  run: () => void;
};

/** One search over pages, actions, tickets and leads. */
export function CommandMenu({
  open,
  onClose,
  commands,
}: {
  open: boolean;
  onClose: () => void;
  commands: Command[];
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  useEffect(() => {
    if (open && !dialog.current?.open) {
      setQuery("");
      setActive(0);
      dialog.current?.showModal();
    }
    if (!open) dialog.current?.close();
  }, [open]);
  useEffect(() => {
    dialog.current
      ?.querySelector('[aria-selected="true"]')
      ?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const groups: string[] = [];
  const shown: Record<string, number> = {};
  const matches = commands.filter((command) => {
    if (command.searchOnly && !words.length) return false;
    const text =
      `${command.label} ${command.detail ?? ""} ${command.group}`.toLowerCase();
    if (!words.every((word) => text.includes(word))) return false;
    if (!groups.includes(command.group)) groups.push(command.group);
    shown[command.group] = (shown[command.group] ?? 0) + 1;
    return shown[command.group] <= 6;
  });
  function run(command: Command | undefined) {
    if (!command) return;
    onClose();
    command.run();
  }
  return (
    <dialog
      ref={dialog}
      className="command-menu"
      aria-label="Search"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClose={onClose}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      {open && (
        <>
          <div className="command-input">
            <Search size={16} aria-hidden />
            <input
              autoFocus
              role="combobox"
              aria-label="Search tickets, leads, pages and actions"
              aria-expanded
              aria-controls="command-list"
              aria-activedescendant={
                matches[active] && `command-${matches[active].id}`
              }
              placeholder="Search tickets, leads, pages and actions"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setActive(0);
              }}
              onKeyDown={(event) => {
                if (event.key === "ArrowDown") {
                  event.preventDefault();
                  setActive(Math.min(matches.length - 1, active + 1));
                } else if (event.key === "ArrowUp") {
                  event.preventDefault();
                  setActive(Math.max(0, active - 1));
                } else if (event.key === "Enter") {
                  event.preventDefault();
                  run(matches[active]);
                }
              }}
            />
            <kbd>Esc</kbd>
          </div>
          <div id="command-list" className="command-list" role="listbox">
            {matches.length === 0 && (
              <p className="command-none">Nothing matches “{query}”.</p>
            )}
            {groups.map((group) => (
              <div key={group} role="group" aria-label={group}>
                <p>{group}</p>
                {matches
                  .filter((command) => command.group === group)
                  .map((command) => {
                    const index = matches.indexOf(command);
                    return (
                      <div
                        key={command.id}
                        id={`command-${command.id}`}
                        className="command-item"
                        role="option"
                        aria-selected={index === active}
                        onPointerMove={() => setActive(index)}
                        onClick={() => run(command)}
                      >
                        {command.icon}
                        <span>{command.label}</span>
                        {command.detail && <small>{command.detail}</small>}
                      </div>
                    );
                  })}
              </div>
            ))}
          </div>
        </>
      )}
    </dialog>
  );
}
