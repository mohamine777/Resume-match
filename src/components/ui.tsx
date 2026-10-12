"use client";

import type { ReactNode, ButtonHTMLAttributes } from "react";

/* ===== Design-system primitives, token-driven, WCAG-friendly ===== */

export function Button({
  children,
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "outline" | "ghost" | "danger";
}) {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-[8px] px-4 py-2 text-sm font-medium transition-all duration-150 disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg)] active:scale-[0.98]";
  const variants = {
    primary:
      "bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)] shadow-sm hover:shadow-md",
    outline:
      "border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-muted)]",
    ghost:
      "text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--surface-muted)]",
    danger:
      "bg-[var(--danger)] text-white hover:opacity-90 shadow-sm",
  };
  return (
    <button className={`${base} ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
}

export function Card({ children, className = "", hover = false }: { children: ReactNode; className?: string; hover?: boolean }) {
  return (
    <div
      className={`surface ${hover ? "surface-hover" : ""} p-6 ${className}`}
    >
      {children}
    </div>
  );
}

export function Badge({
  children,
  tone = "slate",
}: {
  children: ReactNode;
  tone?: "slate" | "green" | "red" | "blue" | "amber";
}) {
  const tones: Record<string, string> = {
    slate: "bg-[var(--surface-muted)] text-[var(--text-secondary)]",
    green: "bg-[var(--accent-soft)] text-[var(--accent)]",
    red: "bg-[var(--danger-soft)] text-[var(--danger)]",
    blue: "bg-[var(--primary-soft)] text-[var(--primary)]",
    amber: "bg-[var(--warning-soft)] text-[var(--warning)]",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

export function Chip({ children, tone = "slate", onRemove }: { children: ReactNode; tone?: "slate" | "green" | "red" | "amber"; onRemove?: () => void }) {
  const tones: Record<string, string> = {
    slate: "border-[var(--border)] text-[var(--text-secondary)]",
    green: "border-[var(--accent)] text-[var(--accent)] bg-[var(--accent-soft)]",
    red: "border-[var(--danger)] text-[var(--danger)] bg-[var(--danger-soft)]",
    amber: "border-[var(--warning)] text-[var(--warning)] bg-[var(--warning-soft)]",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium ${tones[tone]}`}
    >
      {children}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          className="ml-2 text-current opacity-60 hover:opacity-100"
          aria-label="Remove"
        >
          ×
        </button>
      )}
    </span>
  );
}

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className="w-full rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:border-[var(--primary)] focus:outline-none focus:ring-1 focus:ring-[var(--primary)] transition-colors"
      {...props}
    />
  );
}

export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className="w-full rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:border-[var(--primary)] focus:outline-none focus:ring-1 focus:ring-[var(--primary)] transition-colors resize-y"
      {...props}
    />
  );
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className="w-full rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text)] focus:border-[var(--primary)] focus:outline-none focus:ring-1 focus:ring-[var(--primary)] transition-colors"
      {...props}
    />
  );
}

export function Label({ children, htmlFor }: { children: ReactNode; htmlFor?: string }) {
  return (
    <label
      htmlFor={htmlFor}
      className="mb-1.5 block text-sm font-medium text-[var(--text-secondary)]"
    >
      {children}
    </label>
  );
}

export function Spinner({ className = "" }: { className?: string }) {
  return (
    <svg
      className={`h-5 w-5 animate-spin ${className}`}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
    </svg>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`skeleton ${className}`} aria-hidden="true" />;
}

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] p-12 text-center">
      {icon && <div className="mb-3 text-[var(--text-muted)]">{icon}</div>}
      <h3 className="text-lg font-semibold text-[var(--text)]">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-[var(--text-secondary)]">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorBanner({ children }: { children: ReactNode }) {
  return (
    <div
      role="alert"
      className="animate-rise rounded-[8px] border border-[var(--danger)] bg-[var(--danger-soft)] px-3 py-2 text-sm text-[var(--danger)]"
    >
      {children}
    </div>
  );
}

export function ProgressBar({ value, tone = "primary", className = "" }: { value: number; tone?: "primary" | "green" | "amber" | "red"; className?: string }) {
  const colors: Record<string, string> = {
    primary: "var(--primary)",
    green: "var(--accent)",
    amber: "var(--warning)",
    red: "var(--danger)",
  };
  return (
    <div
      className={`h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-muted)] ${className}`}
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="h-full rounded-full transition-all duration-500 ease-out"
        style={{ width: `${Math.min(100, Math.max(0, value))}%`, backgroundColor: colors[tone] }}
      />
    </div>
  );
}

export function ScoreRing({ score, size = 120, animate = true }: { score: number; size?: number; animate?: boolean }) {
  const color = score >= 75 ? "var(--accent)" : score >= 50 ? "var(--warning)" : "var(--danger)";
  const circumference = 2 * Math.PI * 45;
  const offset = circumference * (1 - score / 100);

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox="0 0 100 100" className="-rotate-90">
        <circle cx="50" cy="50" r="45" fill="none" stroke="var(--surface-muted)" strokeWidth="8" />
        <circle
          cx="50"
          cy="50"
          r="45"
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={
            animate
              ? {
                  transition: "stroke-dashoffset 700ms ease-out, stroke 200ms ease",
                }
              : undefined
          }
        />
      </svg>
      <span className="absolute text-2xl font-bold" style={{ color }}>
        {score}
        <span className="block text-xs font-normal text-[var(--text-muted)]">/ 100</span>
      </span>
    </div>
  );
}
