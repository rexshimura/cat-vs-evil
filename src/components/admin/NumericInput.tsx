import React, { useEffect, useState } from 'react';

interface NumericInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> {
  value: number;
  onChange: (value: number) => void;
  fallback?: number;
}

/**
 * Controlled numeric input that lets users backspace/clear freely while typing
 * and commits/clamps the numeric value on blur.
 */
export const NumericInput: React.FC<NumericInputProps> = ({
  value,
  onChange,
  fallback,
  min,
  max,
  onFocus,
  onBlur,
  ...rest
}) => {
  const [focused, setFocused] = useState(false);
  const [text, setText] = useState(String(value));

  useEffect(() => {
    if (!focused) {
      setText(String(value));
    }
  }, [value, focused]);

  const clamp = (n: number) => {
    let out = n;
    if (min !== undefined && out < Number(min)) out = Number(min);
    if (max !== undefined && out > Number(max)) out = Number(max);
    return out;
  };

  return (
    <input
      {...rest}
      type="number"
      min={min}
      max={max}
      value={focused ? text : String(value)}
      onFocus={(e) => {
        setFocused(true);
        setText(String(value));
        onFocus?.(e);
      }}
      onChange={(e) => {
        const raw = e.target.value;
        setText(raw);
        if (raw.trim() === '') return;
        const parsed = Number(raw);
        if (!Number.isNaN(parsed)) {
          onChange(parsed);
        }
      }}
      onBlur={(e) => {
        setFocused(false);
        const parsed = Number(text);
        const defaultVal = fallback ?? (min !== undefined ? Number(min) : 0);
        const committed =
          text.trim() === '' || Number.isNaN(parsed) ? defaultVal : clamp(parsed);
        setText(String(committed));
        onChange(committed);
        onBlur?.(e);
      }}
    />
  );
};
