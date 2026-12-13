import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

interface LabelProps {
  label: string;
  children: ReactNode;
  className?: string;
}

export function Labeled({ label, children, className = "" }: LabelProps) {
  return (
    <label className={`flex flex-col gap-1.5 text-xs font-medium text-ink-soft ${className}`}>
      {label}
      {children}
    </label>
  );
}

export function TextInput({ className = "", ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`glass-input px-3 py-2 text-sm outline-none focus:border-white/25 ${className}`}
      {...props}
    />
  );
}

export function TextArea({ className = "", ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={`glass-input min-h-20 resize-y px-3 py-2 text-sm outline-none focus:border-white/25 ${className}`}
      {...props}
    />
  );
}

export function Select({ className = "", children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={`glass-input appearance-none px-3 py-2 text-sm outline-none focus:border-white/25 [&>option]:bg-neutral-800 ${className}`}
      {...props}
    >
      {children}
    </select>
  );
}
