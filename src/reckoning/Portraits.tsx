import React, { useState } from "react";
import { archive, asset, Face } from "./visual";
import { cards } from "./catalog";

// The gallery is local to the viewer. Cosmetic selections never enter a plan.
export function Portraits({
  id,
  current,
  apply,
}: {
  id: number;
  current?: string;
  apply: (token: string) => void;
}) {
  const [query, search] = useState(""),
    [page, select] = useState(0),
    [token, pick] = useState(current || "");
  const value = query.trim().toLowerCase().replace(/^#/, "");
  const list = value
    ? archive.filter(
        (c) => c.tokenId === value || c.name.toLowerCase().includes(value),
      )
    : archive;
  const selected = archive.find((c) => c.tokenId === token);
  return (
    <>
      <p>
        Preview a portrait for {cards[id].name}. It changes only your view.
        Artwork comes from the public collection.
      </p>
      {selected && (
        <>
          <Face large id={id} token={token} />
          <small>
            #{selected.tokenId} · {selected.name}
          </small>
          <button className="rk-gold" onClick={() => apply(token)}>
            Use portrait
          </button>
        </>
      )}
      <div className="rk-search">
        <input
          value={query}
          placeholder="Name or exact token ID"
          aria-label="Search original portraits"
          onChange={(e) => {
            search(e.target.value);
            select(0);
          }}
        />
      </div>
      <small>{list.length.toLocaleString("en-GB")} portraits</small>
      <div className="rk-portraits">
        {list.slice(page * 12, page * 12 + 12).map((c) => (
          <button
            className={c.tokenId === token ? "on" : ""}
            key={c.tokenId}
            aria-label={c.name + " #" + c.tokenId}
            onClick={(e) => {
              pick(c.tokenId);
              e.currentTarget.closest("dialog")?.scrollTo(0, 0);
            }}
          >
            <img
              alt=""
              src={c.imageUrl}
              onError={(e) => {
                if (!e.currentTarget.src.endsWith("card-back.jpg"))
                  e.currentTarget.src = asset("card-back.jpg");
              }}
            />
            <small>#{c.tokenId}</small>
          </button>
        ))}
      </div>
      <div className="rk-chips">
        <button disabled={!page} onClick={() => select(page - 1)}>
          Previous
        </button>
        <button
          disabled={12 * page + 12 >= list.length}
          onClick={() => select(page + 1)}
        >
          Next
        </button>
      </div>
      {current && (
        <button className="rk-line" onClick={() => apply("")}>
          Restore original
        </button>
      )}
    </>
  );
}
