import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Search, X } from 'lucide-react';
import { EnemyConfig } from '../../types/game';
import { EnemyAvatar } from '../EnemyAvatar';

interface Props {
  enemies: EnemyConfig[];
  value: string;
  onChange: (enemyId: string | undefined) => void;
  placeholder?: string;
  allowNone?: boolean;
}

export const EnemySelectDropdown: React.FC<Props> = ({
  enemies,
  value,
  onChange,
  placeholder = '-- Select Evil --',
  allowNone = true,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);

  const selected = enemies.find((e) => e.id === value);

  useEffect(() => {
    if (!open) return;
    const onMouseDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const filtered = query.trim()
    ? enemies.filter(
        (e) =>
          e.name.toLowerCase().includes(query.toLowerCase()) ||
          e.trait.toLowerCase().includes(query.toLowerCase())
      )
    : enemies;

  return (
    <div ref={rootRef} className="relative mt-0.5">
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`flex w-full items-center justify-between gap-2 rounded-lg border bg-white px-2.5 py-1.5 text-left text-xs font-bold text-[#2b211c] shadow-sm transition-all ${
          open
            ? 'border-[#5b3f8c] ring-2 ring-[#5b3f8c]/20'
            : 'border-[#c5ae86] hover:border-[#876035]'
        }`}
      >
        {selected ? (
          <span className="flex min-w-0 items-center gap-2">
            <EnemyAvatar
              trait={selected.trait}
              spriteKey={selected.spriteKey}
              hasShield={(selected.shieldHp ?? 0) > 0}
              size={22}
              sizePx={selected.sizePx}
              rigConfig={selected.rigConfig}
            />
            <span className="truncate font-extrabold">{selected.name}</span>
            <span className="shrink-0 rounded bg-[#efe1c1] px-1.5 py-0.5 text-[9px] font-black uppercase text-[#6e5a44]">
              {selected.trait}
            </span>
          </span>
        ) : (
          <span className="text-[#8b7355]">{placeholder}</span>
        )}
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-[#6e5a44] transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {/* Glide Dropdown Popover */}
      <div
        className={`absolute left-0 right-0 z-50 mt-1 origin-top overflow-hidden rounded-xl border-2 border-[#876035] bg-[#fffaf0] shadow-[0_14px_32px_rgba(0,0,0,0.28)] transition-all duration-150 ${
          open
            ? 'pointer-events-auto translate-y-0 scale-100 opacity-100'
            : 'pointer-events-none -translate-y-1.5 scale-[0.98] opacity-0'
        }`}
      >
        {/* Search Bar */}
        <div className="flex items-center gap-1.5 border-b border-[#e5d2ab] bg-[#fbf2dd] px-2.5 py-1.5">
          <Search className="h-3.5 w-3.5 shrink-0 text-[#8b7355]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search evil..."
            className="w-full bg-transparent text-xs font-semibold text-[#2b211c] placeholder-[#9c8465] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="rounded p-0.5 text-[#8b7355] hover:bg-[#e5d2ab] hover:text-[#2b211c]"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>

        {/* Options List */}
        <div className="max-h-56 overflow-y-auto p-1">
          {allowNone && (
            <button
              type="button"
              onClick={() => {
                onChange(undefined);
                setOpen(false);
              }}
              className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs font-bold transition ${
                !value
                  ? 'bg-[#e5d2ab] text-[#2b211c]'
                  : 'text-[#8b7355] hover:bg-[#f3e6ca] hover:text-[#2b211c]'
              }`}
            >
              {placeholder}
            </button>
          )}

          {filtered.map((en) => {
            const isSel = en.id === value;
            return (
              <button
                key={en.id}
                type="button"
                onClick={() => {
                  onChange(en.id);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition ${
                  isSel
                    ? 'bg-[#5b3f8c] text-white shadow-sm'
                    : 'text-[#2b211c] hover:bg-[#f3e6ca]'
                }`}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <EnemyAvatar
                    trait={en.trait}
                    spriteKey={en.spriteKey}
                    hasShield={(en.shieldHp ?? 0) > 0}
                    size={24}
                    sizePx={en.sizePx}
                    rigConfig={en.rigConfig}
                  />
                  <span className="truncate font-extrabold">{en.name}</span>
                </span>
                <span className="flex shrink-0 items-center gap-1.5">
                  <span
                    className={`rounded px-1.5 py-0.5 text-[9px] font-black uppercase ${
                      isSel ? 'bg-white/20 text-white' : 'bg-[#efe1c1] text-[#6e5a44]'
                    }`}
                  >
                    {en.trait}
                  </span>
                  <span
                    className={`font-mono-num text-[10px] font-bold ${
                      isSel ? 'text-amber-200' : 'text-[#8b7355]'
                    }`}
                  >
                    {en.hp} HP
                  </span>
                </span>
              </button>
            );
          })}

          {filtered.length === 0 && (
            <div className="py-3 text-center text-xs font-semibold text-[#8b7355]">
              No matching evils
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export interface GlideOption {
  value: string;
  label: string;
}

export const GlideSelect: React.FC<{
  options: GlideOption[];
  value: string;
  onChange: (value: string) => void;
}> = ({ options, value, onChange }) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const selected = options.find((o) => o.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    const onMouseDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`flex w-full items-center justify-between gap-1.5 rounded-lg border-2 bg-white px-2 py-1 text-left text-[11px] font-bold text-[#2b211c] transition-all ${
          open
            ? 'border-[#5b3f8c] ring-2 ring-[#5b3f8c]/20'
            : 'border-[#c8b28a] hover:border-[#876035]'
        }`}
      >
        <span className="truncate">{selected?.label ?? ''}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-[#6e5a44] transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      <div
        className={`absolute left-0 right-0 z-50 mt-1 origin-top overflow-hidden rounded-xl border-2 border-[#876035] bg-[#fffaf0] p-1 shadow-[0_14px_32px_rgba(0,0,0,0.28)] transition-all duration-150 ${
          open
            ? 'pointer-events-auto translate-y-0 scale-100 opacity-100'
            : 'pointer-events-none -translate-y-1.5 scale-[0.98] opacity-0'
        }`}
      >
        <div className="max-h-44 overflow-y-auto">
          {options.map((opt) => {
            const isSel = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`flex w-full items-center rounded-lg px-2 py-1.5 text-left text-[11px] font-bold transition ${
                  isSel
                    ? 'bg-[#5b3f8c] text-white shadow-sm'
                    : 'text-[#2b211c] hover:bg-[#f3e6ca]'
                }`}
              >
                <span className="truncate">{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
