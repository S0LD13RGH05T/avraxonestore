import React from 'react';
import { cn } from '../../lib/utils';

interface FieldWrapperProps {
  label?: string;
  hint?: string;
  error?: string;
  htmlFor?: string;
  className?: string;
  children: React.ReactNode;
}

export function FieldWrapper({
  label,
  hint,
  error,
  htmlFor,
  className,
  children,
}: FieldWrapperProps) {
  return (
    <div className={cn('space-y-1.5', className)}>
      {label && (
        <label
          htmlFor={htmlFor}
          className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400"
        >
          {label}
        </label>
      )}
      {children}
      {error ? (
        <p className="text-[11px] font-medium text-rose-400">{error}</p>
      ) : hint ? (
        <p className="text-[11px] text-zinc-500">{hint}</p>
      ) : null}
    </div>
  );
}

const controlBase =
  'w-full rounded-xl border bg-[#0e1117] px-3.5 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 transition-colors focus:outline-none focus:border-emerald-400/60 focus:ring-2 focus:ring-emerald-400/15 disabled:opacity-50';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  icon?: React.ReactNode;
  wrapperClassName?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, hint, error, icon, className, wrapperClassName, id, ...props }, ref) => {
    const generatedId = React.useId();
    const inputId = id || generatedId;
    return (
      <FieldWrapper label={label} hint={hint} error={error} htmlFor={inputId} className={wrapperClassName}>
        <div className="relative">
          {icon && (
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500">
              {icon}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            className={cn(
              controlBase,
              error ? 'border-rose-500/50 focus:border-rose-400 focus:ring-rose-500/15' : 'border-white/10',
              icon && 'pl-9',
              className
            )}
            {...props}
          />
        </div>
      </FieldWrapper>
    );
  }
);
Input.displayName = 'Input';

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  hint?: string;
  error?: string;
  wrapperClassName?: string;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, hint, error, className, wrapperClassName, id, children, ...props }, ref) => {
    const generatedId = React.useId();
    const selectId = id || generatedId;
    return (
      <FieldWrapper label={label} hint={hint} error={error} htmlFor={selectId} className={wrapperClassName}>
        <select
          ref={ref}
          id={selectId}
          className={cn(
            controlBase,
            'appearance-none bg-[length:16px_16px] bg-[right_0.75rem_center] bg-no-repeat pr-9',
            error ? 'border-rose-500/50 focus:border-rose-400 focus:ring-rose-500/15' : 'border-white/10',
            className
          )}
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%239ca3af' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")`,
          }}
          {...props}
        >
          {children}
        </select>
      </FieldWrapper>
    );
  }
);
Select.displayName = 'Select';

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
  error?: string;
  wrapperClassName?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, hint, error, className, wrapperClassName, id, ...props }, ref) => {
    const generatedId = React.useId();
    const textareaId = id || generatedId;
    return (
      <FieldWrapper label={label} hint={hint} error={error} htmlFor={textareaId} className={wrapperClassName}>
        <textarea
          ref={ref}
          id={textareaId}
          className={cn(
            controlBase,
            'resize-none text-xs leading-relaxed',
            error ? 'border-rose-500/50 focus:border-rose-400 focus:ring-rose-500/15' : 'border-white/10',
            className
          )}
          {...props}
        />
      </FieldWrapper>
    );
  }
);
Textarea.displayName = 'Textarea';

