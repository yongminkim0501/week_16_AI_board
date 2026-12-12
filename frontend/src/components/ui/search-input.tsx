"use client";

// Copyright (c) 2025 coss.com; originally OriginUI.
// Adapted from OriginUI's Search Input on 21st.dev; THIRD_PARTY_NOTICES.md.
import { useId } from "react";
import { Search, X } from "lucide-react";

export function SearchInput({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <div className="search-field">
      <label className="sr-only" htmlFor={id}>
        게시글 검색
      </label>
      <input
        id={id}
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="게시글 검색"
        autoComplete="off"
      />
      <Search className="search-icon" size={17} aria-hidden="true" />
      {value && (
        <button
          type="button"
          aria-label="검색어 지우기"
          onClick={() => onChange("")}
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
}
