import type { ComponentChildren } from 'preact';

interface ButtonProps {
  onClick?: () => void;
  /** The one main action of the screen: orange. */
  primary?: boolean;
  wide?: boolean;
  disabled?: boolean;
  children: ComponentChildren;
}

export function Button({ onClick, primary, wide, disabled, children }: ButtonProps) {
  return (
    <button class={`btn ${primary ? 'primary' : ''} ${wide ? 'wide' : ''}`} disabled={disabled} onClick={onClick}>
      {children}
    </button>
  );
}

export function IconButton({ label, onClick, on, title, children }: { label: string; onClick: () => void; on?: boolean; title?: string; children: ComponentChildren }) {
  return (
    <button class={`icon ${on ? 'on' : ''}`} aria-label={label} aria-pressed={on} title={title ?? label} onClick={onClick}>
      {children}
    </button>
  );
}

interface SegmentedProps<T> {
  label: string;
  value: T;
  options: readonly { value: T; text: string }[];
  onChange: (v: T) => void;
  /** Hug the text instead of filling the line. */
  compact?: boolean;
  /** Many short options on one line. */
  dense?: boolean;
}

/** Pick one of a few: mode, speed, count-in. */
export function Segmented<T extends string | number>({ label, value, options, onChange, compact, dense }: SegmentedProps<T>) {
  return (
    <div class={`seg ${compact ? 'compact' : ''} ${dense ? 'dense' : ''}`} role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} class={o.value === value ? 'on' : ''} aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.text}
        </button>
      ))}
    </div>
  );
}

/** A toggle that stands alone or in a scrolling line of filters. */
export function Pill({ on, onClick, label, children }: { on?: boolean; onClick: () => void; label?: string; children: ComponentChildren }) {
  return (
    <button class={`pill ${on ? 'on' : ''}`} aria-pressed={!!on} aria-label={label} title={label} onClick={onClick}>
      {children}
    </button>
  );
}

/** A small fact; not a button. */
export const Tag = ({ children }: { children: ComponentChildren }) => <span class="tag">{children}</span>;

export const Card = ({ class: cls = '', children }: { class?: string; children: ComponentChildren }) => <section class={`card ${cls}`}>{children}</section>;

/** Titled block of a form-like screen. */
export function Group({ title, children }: { title: string; children: ComponentChildren }) {
  return (
    <section class="group">
      <h2 class="eyebrow">{title}</h2>
      {children}
    </section>
  );
}

/** One setting: text on the left, control on the right. `tag="label"` makes the whole line press the control. */
export function Row({ title, hint, as: As = 'div', stack, children }: { title: string; hint?: ComponentChildren; as?: 'div' | 'label'; stack?: boolean; children?: ComponentChildren }) {
  return (
    <As class={`card row ${stack ? 'stack' : ''}`}>
      <span class="row-text">
        <strong>{title}</strong>
        {hint && <span>{hint}</span>}
      </span>
      {children}
    </As>
  );
}

/** Stars out of 3, filled up to `n`. */
export function Stars({ n, big }: { n: number; big?: boolean }) {
  return (
    <span class={`stars ${big ? 'big' : ''}`} role="img" aria-label={`${n} de 3 estrelas`}>
      {[1, 2, 3].map((k) => <i key={k} class={k <= n ? 'on' : ''}>★</i>)}
    </span>
  );
}
