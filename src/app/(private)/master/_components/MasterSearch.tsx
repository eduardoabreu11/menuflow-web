"use client";

import { Search } from "lucide-react";

type Props = {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  id?: string;
};

export function MasterSearch({ label, placeholder, value, onChange, id }: Props) {
  return (
    <div className="sv-master-search">
      <Search size={17} aria-hidden="true" />
      <input id={id} className="sv-field" type="search" aria-label={label}
        placeholder={placeholder} value={value} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}
