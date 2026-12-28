import { Link, useSearchParams } from "react-router";
import snapshot from "../codex-tree.json";
import styles from "./codex-tree.css?url";

export const handle = { customHead: true };
export const links = () => [{ rel: "stylesheet", href: styles }];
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

type Person = (typeof snapshot.people)[keyof typeof snapshot.people];
type Edge = Person["parents"][number];
const people: Record<string, Person> = snapshot.people;
const records: Record<
  string,
  (typeof snapshot.records)[keyof typeof snapshot.records]
> = snapshot.records;
const branches = new Map([
  ["c", "Bolnick"],
  ["stone", "Stone"],
  ["john", "Pfriender"],
  ["pileri", "Pileri & La Rosa"],
]);
const notes: Record<string, [string, string]> = {
  flb: [
    "The Gross sisters in Brooklyn",
    "Flora and Freda lived together in 1910, 1915 and 1920. Their father Jacob polished jewelry for goldsmiths. Their brother Samuel worked as an office boy in the same trade. By 1920 their mother Lena was widowed. We still need a record connecting this Flora to the Florence who married Max.",
  ],
  jg: [
    "The family trade",
    "The 1910 Brooklyn census lists Jacob as a polisher for goldsmiths and his son Samuel as an office boy. Jacob and Lena reported 18 years of marriage. The 1920 household gives Hungary as both parents’ birthplace.",
  ],
  rstone: [
    "Rose’s signature",
    "A city index spells her surname Heiman. Rose signed her name Herman. The January and April 1927 marriage records agree on her mother’s name, Anna Finkelstein.",
  ],
  ap: [
    "The two towns called Grafenhausen",
    "One marriage index points to Bonndorf. The 1819 birth entry for Apollonia belongs to volume 1380, a register for the other Grafenhausen, near Ettenheim. It names Sebastian Fleig and M. Anna Kienz.",
  ],
  ki: [
    "Kierz, Kuenz or Kienz",
    "Apollonia’s mother appears under three spellings. The 1814 wedding and 1819 birth indexes agree on Kienz. A record naming the same couple and grandparents is dated 1811, three years before the wedding.",
  ],
  giolar: [
    "Father and son",
    "We first read the passenger’s name as Giovanni. Francesca’s birth index and a closer look at the passenger list identify him as Gioacchino. The 1899 wedding names Giovanni as the groom’s father.",
  ],
  domlar: [
    "Which Domenica?",
    "A bride aged 24 in 1899 fits a March 1875 birth. But a child with the same name and parents died that September. A December 1878 entry fits her age on the passenger list and gives a different spelling for her mother. Her birthday remains open.",
  ],
  giusag: [
    "A name repeated four times",
    "On the passenger list Gioacchino identified Giuseppa as his mother. The next line calls her Domenica’s mother-in-law. The two girls below list her as their grandmother. A possible 1920 death record points to Castelvetrano.",
  ],
  vsci: [
    "A surname in several hands",
    "Vito’s possible 1840 death entry gives his wife’s name as Rosa Turtturico. Francesca’s death index reads Zurturrici. The two families could be the same, but the original entries need a closer look.",
  ],
  c: [
    "A boy in Brooklyn",
    "The 1940 census lists a ten-year-old Charles in Max and Flora’s household. His age fits the Charles who later lived in Florida. We still need a record naming the adult Charles’s parents to connect the two.",
  ],
  stone: [
    "The family candy store",
    "The family remembered a candy shop somewhere in New York. In 1940 Joseph hauled candy for wages. Two years later he wrote “Self” and “Candy Store” on his draft card at 7017 18th Avenue, Brooklyn. A note in the margin leads to Joseph and Rose’s 1950 home. We’re still checking whether this is our Stone family.",
  ],
  john: [
    "Three generations in Queens",
    "In 1950 three generations shared John’s home in Queens. The census names him as Andrew’s son. It lists Genevieve as Andrew’s wife, leaving her relationship to John to be confirmed.",
  ],
  pileri: [
    "From Sicily to Brooklyn",
    "Francesca La Rosa crossed the Atlantic as a child in 1914. Her family sailed from Palermo aboard the Hamburg. On the facing page of the passenger list, one Brooklyn contact appears as brother, brother-in-law and uncle.",
  ],
  reb: [
    "Two birthdays",
    "Rubin gave Wilna and December 4, 1879 on his draft card. A birth register from Gelvonai records a Ruvin Bolnik in March 1878. The similar names make the entry worth checking. They may be different men.",
  ],
  st: [
    "The baker on Third Avenue",
    "A Brooklyn directory lists Stephen Pfriender as a baker at 560 Third Avenue. A trade notice lists bakery fixtures under S. Pfriender at the same address.",
  ],
  g: [
    "Two names, one birthday",
    "Genevieve Reissman and Genevieve Bering share a birth date. Census records suggest a change of surname during childhood. The reason remains open.",
  ],
  an: [
    "A birthplace on a wedding record",
    "At her wedding in Brooklyn in 1908, Anna named Grafenhausen as her birthplace. Her parents’ records point to the town near Ettenheim in Baden.",
  ],
  lk: [
    "A possible baptism in 1685",
    "A Baden baptism names Landelinus Kölble and his parents. The father’s name also appears on a 1717 marriage record. Several links between this household and the family in Queens remain open.",
  ],
  f: [
    "A signature in Brooklyn",
    "Her January 30, 1909 birth index names Gioacchino La Rosa and Domenica Indelicato. In 1936 Francesca named Campobello di Mazara as her birthplace. Her naturalization papers include a signed portrait. She later signed as Frances Pileri.",
  ],
  jstone: [
    "From a candy shop to a taxi",
    "Joseph’s 1942 draft card lists his candy store. By the 1950 census, he drove a taxi and reported a 60-hour workweek.",
  ],
};
const paths = new Map<string, string[]>();
function trace(id: string, path: string[]) {
  if (paths.has(id)) throw Error("Review duplicate ancestry path");
  const next = [...path, id];
  paths.set(id, next);
  for (const parent of people[id].parents) trace(parent.id, next);
}
for (const id of branches.keys()) trace(id, []);
const href = (id: string) => "?person=" + encodeURIComponent(id);
const fold = (s: string) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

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
          Family papers <time dateTime="2026-12-27">December 27, 2026</time>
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
