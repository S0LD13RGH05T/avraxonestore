import React from 'react';
import { formatCurrencyInput } from '../../lib/financeValidation';
import { cn } from '../../lib/utils';
import { FieldWrapper } from './Input';

interface CurrencyInputProps {
  label?: string;
  hint?: string;
  error?: string;
  value: string; // formatted string e.g. "1.250,00" or ""
  onChange: (displayValue: string, numericValue: number) => void;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  wrapperClassName?: string;
}

export function CurrencyInput({
  label,
  hint,
  error,
  value,
  onChange,
  placeholder = '0,00',
  required,
  disabled,
  className,
  wrapperClassName,
}: CurrencyInputProps) {
  const inputId = React.useId();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { display, numeric } = formatCurrencyInput(e.target.value);
    onChange(display, numeric);
  };

  return (
    <FieldWrapper label={label} hint={hint} error={error} htmlFor={inputId} className={wrapperClassName}>
      <div className="relative">
        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-xs font-semibold text-zinc-500">
          R$
        </span>
        <input
          id={inputId}
          type="text"
          inputMode="numeric"
          required={required}
          disabled={disabled}
          value={value}
          onChange={handleChange}
          placeholder={placeholder}
          className={cn(
            'w-full rounded-xl border bg-[#0e1117] py-2.5 pl-10 pr-3.5 font-mono text-sm font-semibold tabular-nums text-zinc-100 placeholder-zinc-600 transition-colors focus:outline-none focus:border-emerald-400/60 focus:ring-2 focus:ring-emerald-400/15 disabled:opacity-50',
            error ? 'border-rose-500/50 focus:border-rose-400 focus:ring-rose-500/15' : 'border-white/10',
            className
          )}
        />
      </div>
    </FieldWrapper>
  );
}

