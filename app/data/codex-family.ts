import snapshot from "../codex-tree.json";
type Person = (typeof snapshot.people)[keyof typeof snapshot.people];
export type Edge = Person["parents"][number];
export const people: Record<string, Person> = snapshot.people;
export const records: Record<
  string,
  (typeof snapshot.records)[keyof typeof snapshot.records]
> = snapshot.records;
export const branches = new Map([
  ["c", "Bolnick"],
  ["stone", "Stone"],
  ["john", "Pfriender"],
  ["pileri", "Pileri & La Rosa"],
]);
export const notes: Record<string, [string, string]> = {
  flb: [
    "The Gross sisters in Brooklyn",
    "Flora and Freda lived together in 1910, 1915 and 1920. Their father Jacob polished jewelry for goldsmiths. Their brother Samuel worked as an office boy in the same trade. By 1920 their mother Lena was widowed. Flora’s Manhattan birth certificate and Florence Bolnick’s federal record give the same birthday, December 13, 1904. Both name Jacob Gross. Their spellings of Lena’s surname differ.",
  ],
  andreap: [
    "Andrea’s two surnames",
    "Ravenna recorded Andrea’s birth on January 23, 1904 under his mother’s surname, Baroncelli. When Giuseppa and Giuseppe Pileri married in 1906, they told the registrar that Andrea was their son. Giuseppe formally acknowledged him. Andrea arrived in New York on January 24, 1921. His later declaration gives January 24 as his birthday.",
  ],
  giubaron: [
    "Giuseppa registered her son",
    "On January 27, 1904, Giuseppa Baroncelli of San Biagio reported the birth of her son four days earlier. The clerk identified her as Gaetano’s daughter. We infer his surname from hers. Her marriage record names Giulia Vernocchi as her mother. It gives Giuseppa’s birthday as March 1, 1885, a year younger than her age in the birth register suggests.",
  ],
  gipil: [
    "Two Andreas",
    "Giuseppe’s 1906 marriage record names his late father Andrea. At the bottom of the same page, Giuseppe acknowledged his two-year-old son, also named Andrea. The clerk cited the boy’s original birth entry, number 46.",
  ],
  andpar: [
    "A farmer in Parco",
    "On February 6, 1880, Andrea Pileri, a 40-year-old farmer, registered the birth of his son Giuseppe. His wife Concetta Terranova had given birth the previous afternoon. A note in the margin records Giuseppe’s wedding in Ravenna 26 years later.",
  ],
  jwei: [
    "A birthday in Baden",
    "John and Minnie both gave Baden as their birthplace in the 1920 census. A Waldkirch baptism lists a Johann Weimann born on John’s exact birthday, February 17, 1857. We still need a record connecting that child to Queens.",
  ],
  mtam: [
    "Two records in Campobello",
    "Marianna’s 1837 death index names Gioachino La Rosa as her husband. The 1855 entry for a man of that name lists Marianna Tumborello as his wife. Each entry also names a pair of parents. The spellings vary, and we still need to check the original pages.",
  ],
  jg: [
    "The family trade",
    "The 1910 Brooklyn census lists Jacob as a polisher for goldsmiths and his son Samuel as an office boy. Jacob and Lena reported 18 years of marriage. The 1920 household gives Hungary as both parents’ birthplace.",
  ],
  ch: [
    "A Christmas week baptism",
    "Christianus Holler was born and baptized on December 20, 1786 in Grafenhausen. His baptism and his 1812 marriage to Victoria Hofstätter both name Benedict Holler and Justina Sprang as his parents.",
  ],
  ben: [
    "Holler or Hollers",
    "A 1745 baptism lists Benedictus Hollers, son of Michael and Anna Maria. The marriage indexes give similar names for his parents but disagree on whether he married Justina in 1770 or 1771.",
  ],
  mh: [
    "Two men who may be the same Michael",
    "Hans Georg Holler and Catharina Ludwig had a son baptized Joannes Michael in 1710. He would have been 26 when Michael Holler married Anna Maria Galleerin in 1737. The marriage index gives no parents.",
  ],
  ga: [
    "The Galleer name",
    "Mathiss Galleer and Maria Mertzwiler had a daughter baptized Anna Maria in Grafenhausen in 1709. Her name and age fit the 1737 bride. We still need a record tying the two events together.",
  ],
  rstone: [
    "Three families on East 9th Street",
    "Rose signed her name Herman. She and Murray Herman gave the same address on their 1927 marriage papers, 3064 East 6th Street. In 1930 the census listed the Stones, the Hermans and the Petersons at 1320 East 9th Street. Joseph and Murray both drove taxis.",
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
    "A Brooklyn birth index lists Charles I. Bolnick under certificate 12950. The 1940 census lists a ten-year-old Charles in Max and Flora’s household. His age fits the Charles who later lived in Florida. We still need a record naming the adult Charles’s parents to connect the two.",
  ],
  stone: [
    "The family candy store",
    "In 1940 Joseph hauled candy for wages. In 1942 he wrote “Self” and “Candy Store” on his draft card. A city photographer captured the storefront at that address. Above the door, a sign for ice cream sits between “Soda-Candy” and “Stationery.” The photo may predate Joseph’s time there.",
  ],
  john: [
    "Three generations in Queens",
    "In 1950 three generations shared John’s home in Queens. The census names him as Andrew’s son. It lists Genevieve as Andrew’s wife, leaving her relationship to John to be confirmed.",
  ],
  pileri: [
    "From Sicily to Brooklyn",
    "Francesca La Rosa crossed the Atlantic as a child in 1914. Her family sailed from Palermo aboard the Hamburg. The same Brooklyn contact appears as brother, brother-in-law and uncle on the passenger list. By 1936 Francesca lived on Heyward Street. Four years later she gave the same address on her citizenship petition.",
  ],
  reb: [
    "Two birthdays",
    "Rubin gave Wilna and December 4, 1879 on his draft card. A birth register from Gelvonai records a Ruvin Bolnik in March 1878. The similar names make the entry worth checking. They may be different men.",
  ],
  st: [
    "A baker and an electrician in Brooklyn",
    "In July 1904, a young married man advertised for work helping a baker. Two days later, a second ad offered to learn a trade. Both gave the name Pfriender and the address 735 Metropolitan Avenue. The next June, the census listed Stephen, a baker, and his son Joseph, an electrician, at that address. Neither ad gives a first name.",
  ],
  jw: [
    "Three generations in Queens",
    "In 1915 Jennie Bering and her six-year-old daughter Genevieve lived in the household of Jennie’s father, John. Five years later John and Minnie appear at the same house number in Queens. Jennie and Genevieve appear together in the Bronx under the surname Reissmann.",
  ],
  g: [
    "From Bering to Reissmann",
    "In 1915, six-year-old Genevieve and Jennie Bering lived with the Weinmann family. In June 1919, Jennie Bering and Arthur Reissman appear under Queens marriage license 1351. The 1920 census lists Genevieve as Reissmann in Arthur’s household. The records leave her birth father and any formal adoption unresolved.",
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
  mxst: [
    "Four children in Brooklyn",
    "In 1900 Max and Annie Stone lived with two children. Ten years later Max waited tables in a café, and the census listed Martha, Benjamin, Joseph and Gussie at home. Annie reported five births and four surviving children.",
  ],
  jstone: [
    "From a candy shop to a taxi",
    "Joseph drove a taxi in 1930. He later ran a candy store, then went back to driving a taxi. In 1950 he reported a 60-hour workweek. A note on his draft card connects the store to his later home.",
  ],
};
export const paths = new Map<string, string[]>();
function trace(id: string, path: string[]) {
  if (paths.has(id)) throw Error("Review duplicate ancestry path");
  const next = [...path, id];
  paths.set(id, next);
  for (const parent of people[id].parents) trace(parent.id, next);
}
for (const id of branches.keys()) trace(id, []);
export const href = (id: string) => "?person=" + encodeURIComponent(id);
export const fold = (s: string) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
