export type Confidence = "proven" | "probable" | "lead" | "disputed" | "disproven";

export interface FactEvent {
  date?: string | null;
  place?: string | null;
  lat?: number | null;
  lng?: number | null;
  sources?: string[];
  notes?: string | null;
  kind?: string;
  confidence?: Confidence;
}

export interface MediaItem {
  file: string;
  caption: string;
  type: string;
  source_id?: string;
  title?: string;
  story?: string;
  credit?: string;
  confidence?: Confidence;
  transcription?: string;
  translation?: string;
}

export interface Person {
  id: string;
  ahnentafel?: number | null;
  generation: number;
  branch: string;
  name: string;
  variants?: string[];
  sex: "M" | "F" | "U";
  living: boolean;
  status: string;
  birth?: FactEvent | null;
  death?: FactEvent | null;
  burial?: FactEvent | null;
  occupation?: string | null;
  military?: string | null;
  residences?: FactEvent[];
  media?: MediaItem[];
  biography?: string;
  leads?: string[];
  notes?: string;
}

export interface ParentLink {
  id: string;
  child_id: string;
  parent_id: string;
  role: "father" | "mother";
  confidence: Confidence;
  basis?: string;
  sources: string[];
  blind_verified?: boolean;
  gap?: string | null;
}

export interface RecordImage {
  file: string;
  box?: [number, number, number, number] | null;
  note?: string;
}

export interface SourceRecord {
  id: string;
  title: string;
  type: string;
  independence_group?: string;
  repository?: string;
  citation: string;
  url?: string;
  local_file?: string;
  verbatim?: string;
  images?: RecordImage[];
}

export interface Story {
  id: string;
  title: string;
  person_ids: string[];
  branch: string;
  era: string;
  summary: string;
  body: string;
  source_ids: string[];
  image?: string;
}

export interface Mystery {
  id: string;
  person_id: string;
  branch: string;
  title: string;
  question: string;
  priority: "high" | "medium" | "low";
  status: "open" | "resolved";
  for_relatives?: boolean;
  next_record?: string;
}

export interface Conflict {
  id: string;
  person_id: string;
  fact: string;
  readings: string[];
  status: "open" | "resolved";
  settle?: string;
  resolution?: string;
}

export interface ChapterSentence {
  text: string;
  sources: string[];
  confidence: Confidence;
}

export interface Chapter {
  id: string;
  title: string;
  branch: string;
  span: string;
  entries: { person_id: string; generation: number; sentences: ChapterSentence[] }[];
}

export interface BranchMeta {
  label: string;
  color: string;
  root_person: string;
}

export interface FamilyDataset {
  generated_at: string;
  redacted_living: boolean;
  title: string;
  branches: Record<string, BranchMeta>;
  people: Record<string, Person>;
  links: ParentLink[];
  sources: Record<string, SourceRecord>;
  stories: Story[];
  mysteries: Mystery[];
  conflicts?: Conflict[];
  chapters?: Chapter[];
  journey?: JourneyScene[];
  stats: {
    total_people: number;
    total_sources: number;
    total_stories: number;
    total_mysteries: number;
  };
}

export interface WorldPathsData {
  width: number;
  height: number;
  countries: string[];
  states: string[];
}

export interface ArtifactHotspot {
  label: string;
  detail?: string;
  x: number; // 0..100 percentage across image width
  y: number; // 0..100 percentage down image height
  zoom: number; // e.g. 3.2
}

export interface ResolvedArtifact {
  id: string;
  file: string;
  title: string;
  subtitle: string;
  dateLabel: string;
  year: number | null;
  type: string;
  person: Person;
  source?: SourceRecord;
  narrative: string;
  transcription?: string;
  translation?: string;
  hotspots: ArtifactHotspot[];
}

export interface JourneyScene {
  id: string;
  title: string;
  years: [number, number];
  focus: { lat: number; lng: number; zoom: number };
  person_ids: string[];
  body: string;
  story_ids?: string[];
}
