import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams, useNavigate } from "react-router";
import Fan from "./codex-fan";
import {
  people,
  records,
  notes,
  branches,
  paths,
  fold,
  href,
} from "../data/codex-family";
const views = ["Tree", "Records", "Timeline", "Places", "Stories"];
const places: [string, number, number, string][] = [
  [
    "New York",
    -74,
    40.7,
    "c john a g jw jwei min wr jh an st idp f andreap maxb flb jg lb reb ids jstone rstone mxst acst",
  ],
  ["South Florida", -80.14, 26.1, "c maxb flb"],
  [
    "Baden",
    7.8,
    48.3,
    "an ap ki sf ru mk ce ch vh eu lk ben bo sh jwei min jweisr gganz",
  ],
  [
    "Western Sicily",
    12.8,
    37.6,
    "f giolar domlar giovsr giusag pietind macc vind dguc pietold ftam gguc amoc gioold mtam vag fsci dag gfer vsci rzur gsci acra andreap gipil",
  ],
  ["Vilnius", 25.28, 54.68, "reb ids"],
];
const storyPhotos: Record<string, string[]> = {
  stone: ["sodaPhoto", "stepsPhoto"],
  reb: ["rubPhoto"],
  andreap: ["troutPhoto"],
  pileri: ["heyPhoto"],
};
const abstracts: Record<string, string> = {
  sodaPhoto:
    "The board in front reads 6172–3 BK. It identifies the parcel on Joseph’s draft card. The signs confirm a candy store, though the photograph does not identify the operator.",
  stepsPhoto:
    "The number above the door matches the Stones’ 1940 census entry. Two households rented here. The people on the steps are unidentified.",
  rubPhoto:
    "The brick house stands on the parcel Rubin listed on his 1942 draft card.",
  troutPhoto:
    "Andrea’s 1934 declaration gives the address of this parcel, one door from the family’s likely 1930 census address.",
  heyPhoto:
    "Francesca gave this address in both her 1936 declaration and 1940 petition.",
  char30:
    "The Brooklyn register lists Charles I. Bolnick under number 12950. It omits the parents’ names.",
  shop42:
    "Joseph Stone wrote “Self” and “Candy Store” on the card. A handwritten change of address connects the store to the home where Joseph and Rose lived in 1950.",
  "JJ36-LN1":
    "Read lines 3–6. A crossed-out Indelicato beside Domenica helped identify Francesca’s parents. The next page names the family’s contact in Brooklyn.",
  "XQX4-VXQX":
    "The birth index gives January 30, 1909, the date Francesca later gave in Brooklyn. It names Gioacchino La Rosa and Domenica Indelicato.",
  "XQFR-ZLY3":
    "The Campobello marriage index names both sets of parents. The bride’s age conflicts with the passenger list. Her exact birth date remains open.",
  arg21:
    "On line 25, Andrea names his father Giuseppe in Palermo. The next page names his uncle in New York.",
  arg21b:
    "The birthplace columns at the far right both read Ravenna. Parco was his last residence.",
  flora04:
    "Flora was the sixth living child. Her parents Jakob and Lina were both born in Hungary. Lina’s birth surname reads Bleier.",
  "2WDC-B4F":
    "The birth index names John Weiman and Minnie Brennes. Jennie’s marriage gives Weinmann and Beneis. Both records name John and Minnie.",
  "2WGK-64H":
    "This likely death record for Jennie gives Josephine as her mother and a birth date two days earlier. Her birth and marriage records agree on Minnie.",
  wein20:
    "John and Minnie appear on lines 68 and 69. Their house number matches the one recorded for the family in 1915.",
  gross10:
    "Jacob and Lena reported eight children, six living. Their daughter Flora was six.",
  gross20:
    "Lena appears as a widow with Charles, Freda and Flora. The children’s entries give Hungary for both parents’ birthplaces.",
  "QKBT-3RDS":
    "The register number places Apollonia in Grafenhausen near Ettenheim. Her mother’s surname reads Kienz in this index.",
  vilOrig:
    "The names and fathers resemble the New York records. The bride’s name and the groom’s age need further checking before linking the two families.",
  pf: "The 1950 schedule shows three generations together. John appears as Andrew’s son. Genevieve appears as Andrew’s wife.",
  decFr:
    "The declaration includes a signed portrait. Francesca names Campobello di Mazara as her birthplace and reports a Brooklyn marriage in 1929.",
};
const catalogue = Object.entries(records);
const years: Record<string, number> = {
  m08: 1908,
  m28: 1928,
  birth09: 1909,
  "Q2C2-YP5H": 1922,
  certstone: 1927,
  rubCen: 1920,
  gelOrig: 1878,
  vilOrig: 1900,
  pf: 1950,
  fixtures: 1896,
  gg28: 1928,
  ag28: 1928,
  "WQZB-J4N2": 1942,
  destinationFr: 1914,
};
function year(key: string) {
  return (
    years[key] ||
    Number(records[key].title.match(/\b(16|17|18|19|20)\d{2}\b/)?.[0] || 0)
  );
}
const events = catalogue
  .filter(([key]) => year(key))
  .sort(([a], [b]) => year(a) - year(b));
const citations = new Map(
  catalogue.map(([key]) => [
    key,
    Array.from(paths.keys()).filter((id) => people[id].records.includes(key)),
  ]),
);
const peopleFor = (key: string) => citations.get(key) || [];
function roster(ids: string[], base: string) {
  return ids.map((id) => (
    <Link
      key={id}
      to={base + "&focus=" + id}
      className="rosterRow"
      preventScrollReset
    >
      {people[id].name}
      <span>{people[id].dates || branches.get(paths.get(id)![0])}</span>
    </Link>
  ));
}
function Sheet({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="sheetContents">
        <button className="dismiss" aria-label="Close" onClick={onClose}>
          ×
        </button>
        {children}
      </div>
    </dialog>
  );
}
export default function Atlas() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const view =
    views.find((v) => v.toLowerCase() === params.get("view")) || views[0];
  const base = "?view=" + view.toLowerCase();
  const focus = params.get("focus") || "";
  const path = paths.get(focus);
  const place = places.find(([name]) => name === params.get("place"));
  const key = params.get("record") || "";
  const record = Object.hasOwn(records, key) ? records[key] : null;
  const [searching, search] = useState(false);
  const [query, filter] = useState("");
  const [term, lookup] = useState("");
  const selected = path ? people[focus] : null;
  const uncertain = path?.some(
    (k, i) =>
      i && people[path[i - 1]].parents.some((p) => p.id === k && p.candidate),
  );
  const close = () => {
    search(false);
    if (!searching) navigate(base, { preventScrollReset: true });
  };
  const matches = Array.from(paths.keys()).filter((id) =>
    fold(people[id].name).includes(fold(term)),
  );
  const hits = catalogue.filter(([k, r]) =>
    fold(
      [r.type, r.title, ...peopleFor(k).map((id) => people[id].name)].join(" "),
    ).includes(fold(query)),
  );
  const recordLink = (k: string) => base + "&record=" + encodeURIComponent(k);
  return (
    <main className="atlas">
      <noscript>
        <a className="plainLink" href="?view=reader">
          Open the text tree without JavaScript
        </a>
      </noscript>
      <div className="atlasBar">
        <Link className="atlasBrand" to="?view=tree">
          Family papers
        </Link>
        <span>Research in progress</span>
        <Link to="?view=reader">Text view</Link>
        <button
          onClick={() => {
            lookup("");
            search(true);
          }}
        >
          <svg
            width="17"
            height="17"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            aria-hidden="true"
          >
            <circle cx="8" cy="8" r="6" />
            <path d="m13 13 5 5" />
          </svg>
          Search
        </button>
      </div>
      {view === "Tree" && <Fan focus={focus} />}
      {view === "Places" && (
        <div className="geo">
          <div className="ocean">
            {places.map(([name, x, y, ids]) => (
              <Link
                key={name}
                to={base + "&place=" + encodeURIComponent(name)}
                style={{ left: (x + 90) / 1.2 + "%", top: (67 - y) * 2 + "%" }}
              >
                <b>{ids.split(" ").length}</b>
                {name}
              </Link>
            ))}
          </div>
          <div className="placeList">
            {places.map(([name, , , ids]) => (
              <Link
                className="rosterRow"
                key={name}
                to={base + "&place=" + encodeURIComponent(name)}
              >
                {name}
                <span>{ids.split(" ").length} profiles</span>
              </Link>
            ))}
          </div>
          <p>
            Places named in records and proposed matches. Coastlines by Natural
            Earth.
          </p>
        </div>
      )}
      {view === "Records" && (
        <section className="library">
          <h1>Family records</h1>
          <input
            type="search"
            aria-label="Filter records"
            value={query}
            placeholder="Name, year, place or record type"
            onChange={(e) => filter(e.target.value)}
          />
          <p>{hits.length} references. Some archives require sign-in.</p>
          <div className="shelves">
            {hits.map(([k, r]) => (
              <Link key={k} to={recordLink(k)} preventScrollReset>
                <small>{r.type}</small>
                <h2>{r.title}</h2>
                <span>{new URL(r.url).hostname.replace(/^www\./, "")}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
      {view === "Timeline" && (
        <section className="library chronology">
          <h1>Through the records</h1>
          <p>Dates refer to records, including proposed matches.</p>
          {events.map(([k, r], i) => (
            <Link key={k} to={recordLink(k)} preventScrollReset>
              <time>
                {!i || year(events[i - 1][0]) !== year(k) ? year(k) : ""}
              </time>
              <div>
                <small>{r.type}</small>
                <h2>{r.title}</h2>
              </div>
            </Link>
          ))}
        </section>
      )}
      {view === "Stories" && (
        <section className="library chronicle">
          <h1>Family stories</h1>
          {Array.from(branches).map(([root, title]) => (
            <section key={root}>
              <h2>{title}</h2>
              {Object.entries(notes)
                .filter(([id]) => paths.get(id)?.[0] === root)
                .map(([id, [name, body]]) => (
                  <article key={id}>
                    <h3>{name}</h3>
                    <p>{body}</p>
                    <Link preventScrollReset to={base + "&focus=" + id}>
                      {people[id].name} ↗
                    </Link>
                    {storyPhotos[id]?.map((key) => (
                      <a
                        className="storyPhoto"
                        key={key}
                        href={records[key].url}
                        rel="noreferrer"
                        target="_blank"
                      >
                        View photo — {records[key].title} ↗
                      </a>
                    ))}
                  </article>
                ))}
            </section>
          ))}
        </section>
      )}
      <nav aria-label="Explore family history">
        {views.map((v) => (
          <Link
            key={v}
            to={"?view=" + v.toLowerCase()}
            aria-current={view === v ? "page" : undefined}
          >
            {v}
          </Link>
        ))}
      </nav>
      {searching ? (
        <Sheet title="Search people" onClose={close}>
          <h2>Search people</h2>
          <input
            autoFocus
            type="search"
            aria-label="Search by name"
            value={term}
            onChange={(e) => lookup(e.target.value)}
            placeholder="First or last name"
          />
          <div
            onClick={(e) => {
              if ((e.target as Element).closest("a")) search(false);
            }}
          >
            {roster(matches, base)}
            {!matches.length && <p>No matching names.</p>}
          </div>
        </Sheet>
      ) : selected && path ? (
        <Sheet key={focus} title={selected.name} onClose={close}>
          <small>{branches.get(path[0])} branch</small>
          <h2>{selected.name}</h2>
          <p>{[selected.dates, selected.place].filter(Boolean).join(", ")}</p>
          {uncertain && (
            <p className="flag">This line includes a proposed connection.</p>
          )}
          <Link
            className="primaryAction"
            to={view === "Tree" ? href(focus) : "?view=tree&focus=" + focus}
          >
            {view === "Tree" ? "Read family line" : "Show in tree"}
          </Link>
          {notes[focus] && (
            <>
              <h3>{notes[focus][0]}</h3>
              <p>{notes[focus][1]}</p>
            </>
          )}
          {selected.parents.length > 0 && <h3>Parents</h3>}
          {selected.parents.map((p) => (
            <Link
              className="rosterRow"
              key={p.id}
              to={base + "&focus=" + p.id}
              preventScrollReset
            >
              {people[p.id].name}
              <span>{p.role === "Acknowledged father" ? "Acknowledged" : p.candidate ? "Candidate" : "Supported"}</span>
            </Link>
          ))}
          {path.length > 1 && (
            <>
              <h3>Back down the line</h3>
              {roster(path.slice(-2, -1), base)}
            </>
          )}
          <h3>Records</h3>
          {selected.records.map((k) => (
            <a
              key={k}
              className="rosterRow"
              href={records[k].url}
              target="_blank"
              rel="noreferrer"
            >
              {records[k].title} ↗
            </a>
          ))}
        </Sheet>
      ) : place ? (
        <Sheet title={place[0]} onClose={close}>
          <h2>{place[0]}</h2>
          <p>People linked to this area, including possible matches.</p>
          {roster(place[3].split(" "), base)}
        </Sheet>
      ) : record ? (
        <Sheet title={record.title} onClose={close}>
          <small>{record.type}</small>
          <h2>{record.title}</h2>
          {abstracts[key] && <p>{abstracts[key]}</p>}
          <a
            className="primaryAction"
            href={record.url}
            target="_blank"
            rel="noreferrer"
          >
            Open archive ↗
          </a>
          <h3>Profiles citing this record</h3>
          {roster(peopleFor(key), base)}
        </Sheet>
      ) : null}
    </main>
  );
}
