import { Link, useSearchParams } from "react-router";
import {
  people,
  records,
  type Edge,
  paths,
  branches,
  fold,
  href,
  notes,
} from "../data/codex-family";
import Atlas from "../components/codex-atlas";
import atlasStyles from "./codex-atlas.css?url";
import styles from "./codex-tree.css?url";

export const handle = { customHead: true };
export const links = () => [
  { rel: "stylesheet", href: styles },
  { rel: "stylesheet", href: atlasStyles },
];
export const meta = () => [
  { title: "Family papers | The family tree" },
  { property: "og:title", content: "Family papers | The family tree" },
  {
    property: "og:description",
    content:
      "Explore four family branches and the records behind them. Research in progress.",
  },
  { name: "robots", content: "noindex, nofollow, noarchive" },
  { name: "referrer", content: "no-referrer" },
];
export const headers = () => ({
  "X-Robots-Tag": "noindex, nofollow, noarchive",
});

function Limb({
  id,
  edge,
  level = 0,
}: {
  id: string;
  edge?: Edge;
  level?: number;
}) {
  const person = people[id];
  const content = (
    <>
      <small>
        {edge
          ? edge.role + (edge.candidate ? " / Candidate" : " / Supported")
          : "Selected"}
      </small>
      <strong>{person.name}</strong>
      {person.dates && <span>{person.dates}</span>}
    </>
  );
  return (
    <div className="limb">
      {edge ? (
        <Link
          className={edge.candidate ? "person possible" : "person"}
          to={href(id)}
        >
          {content}
        </Link>
      ) : (
        <div className="person focusPerson">{content}</div>
      )}
      {level < 2 && person.parents.length > 0 && (
        <div className="twigs">
          {person.parents.map((parent) => (
            <Limb
              key={parent.id}
              id={parent.id}
              edge={parent}
              level={level + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function Lineage({
  id,
  edge,
  selected,
}: {
  id: string;
  edge?: Edge;
  selected: string;
}) {
  const person = people[id];
  return (
    <li>
      <Link to={href(id)} aria-current={selected === id ? "page" : undefined}>
        {edge && (
          <small className={edge.candidate ? "unverified" : ""}>
            {edge.role} / {edge.candidate ? "Candidate" : "Supported"}
          </small>
        )}
        {person.name} <span>{person.dates}</span>
      </Link>
      {person.parents.length > 0 && (
        <ul>
          {person.parents.map((parent) => (
            <Lineage
              key={parent.id}
              id={parent.id}
              edge={parent}
              selected={selected}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

export default function FamilyTree() {
  const [params] = useSearchParams();
  if (
    !params.has("person") &&
    !params.has("name") &&
    params.get("view") !== "reader"
  )
    return <Atlas />;
  const path = paths.get(params.get("person") || "") || ["c"];
  const id = path[path.length - 1];
  const person = people[id];
  const query = params.get("name")?.trim() || "";
  const matches = [...paths.keys()].filter((key) =>
    fold(people[key].name).includes(fold(query)),
  );
  const uncertain = path.some(
    (key, i) =>
      i && people[path[i - 1]].parents.some((p) => p.id === key && p.candidate),
  );
  return (
    <main className="papers">
      <header>
        <div>
          <svg
            width="38"
            height="42"
            viewBox="0 0 38 42"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path d="M19 38V18M19 28 5 14V8m14 20 14-14V8M10 38h18" />
            <circle cx="5" cy="5" r="3" />
            <circle cx="33" cy="5" r="3" />
            <circle cx="19" cy="14" r="4" />
          </svg>
          <Link to="?view=tree">Family fan</Link>{" "}
          <time dateTime="2026-12-27">December 27, 2026</time>
        </div>
      </header>
      <section>
        <div className="mast">
          <div>
            <h1>Family tree</h1>
            <p>Research in progress. Living relatives are omitted.</p>
          </div>
          <form role="search" action="/codex/tree" key={query}>
            <input
              type="search"
              name="name"
              aria-label="Search all branches"
              placeholder="Search all branches"
              defaultValue={query}
              required
            />
            <button>Find</button>
          </form>
        </div>
        {query && (
          <aside>
            <Link to={href(id)}>Clear search</Link>
            <h2>
              {matches.length} results for “{query}”
            </h2>
            {matches.map((key) => (
              <Link key={key} to={href(key)}>
                {people[key].name}{" "}
                <span>{branches.get(paths.get(key)![0])}</span>
              </Link>
            ))}
          </aside>
        )}
        <nav aria-label="Family branches">
          {[...branches].map(([key, label]) => (
            <Link
              key={key}
              aria-current={path[0] === key ? "true" : undefined}
              to={href(key)}
            >
              {label}
            </Link>
          ))}
        </nav>
        {path.length > 1 && (
          <div className="trail">
            {path.slice(0, -1).map((key) => (
              <Link key={key} to={href(key)}>
                {people[key].name}
              </Link>
            ))}
            {person.name}
          </div>
        )}
        <div className="diagram">
          <Limb id={id} />
        </div>
        <p className="key">
          {uncertain && <b>This path includes a candidate. </b>}Each label
          describes one parent link. Dashed cards mark proposed parents.
        </p>
        <details key={"lineage-" + id}>
          <summary>Full {branches.get(path[0])} branch</summary>
          <ul className="lineage">
            <Lineage id={path[0]} selected={id} />
          </ul>
        </details>
        <details key={id}>
          <summary>Browse all {paths.size - 2} people</summary>
          <div className="directory">
            {[...branches].map(([root, label]) => (
              <div key={root}>
                <h3>{label}</h3>
                {[...paths.keys()]
                  .filter(
                    (key) =>
                      paths.get(key)![0] === root &&
                      key !== "stone" &&
                      key !== "pileri",
                  )
                  .sort((a, b) =>
                    people[a].name.localeCompare(people[b].name, "en"),
                  )
                  .map((key) => (
                    <Link key={key} to={href(key)}>
                      {people[key].name}
                    </Link>
                  ))}
              </div>
            ))}
          </div>
        </details>
        <div className="notes">
          <article>
            <small>{person.place || branches.get(path[0])}</small>
            <h2>{notes[id]?.[0] || person.name}</h2>
            {notes[id] && <p>{notes[id][1]}</p>}
            {!person.parents.length && (
              <p>Earlier parents have yet to be identified here.</p>
            )}
            {path.length > 1 && (
              <Link to={href(path[path.length - 2])}>
                ← Back to {people[path[path.length - 2]].name}
              </Link>
            )}
          </article>
          <div>
            <h2>Research records</h2>
            {person.records.map((key) => {
              const record = records[key];
              return (
                <a key={key} href={record.url} target="_blank" rel="noreferrer">
                  <small>{record.type}</small>
                  {record.title} ↗
                </a>
              );
            })}
          </div>
        </div>
      </section>
    </main>
  );
}
