export type Confidence = "proven" | "probable" | "lead" | "disputed" | "disproven";

export interface VitalEvent {
  date: string | null;
  place: string | null;
  lat?: number | null;
  lng?: number | null;
  sources?: string[];
}

export interface Residence {
  date: string | null;
  place: string;
  lat?: number | null;
  lng?: number | null;
  sources?: string[];
}

export interface MediaItem {
  file: string;
  caption: string;
  type: "portrait" | "census" | "vital" | "newspaper" | "headstone" | "immigration" | "military" | "crop";
  source_id?: string;
  transcription?: string;
  translation?: string;
}

export interface Person {
  id: string;
  ahnentafel: number | null;
  generation: number;
  branch: "root" | "bolnick" | "stone" | "pfriender" | "larosa-pileri";
  name: string;
  variants?: string[];
  sex?: "M" | "F" | "U";
  living?: boolean | null;
  status?: string;
  birth?: VitalEvent | null;
  death?: VitalEvent | null;
  burial?: VitalEvent | null;
  occupation?: string | null;
  military?: string | null;
  residences?: Residence[];
  siblings_for_disambiguation?: string[];
  media?: MediaItem[];
  notes?: string;
  biography?: string;
  research_stage?: string;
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

export interface SourceRecord {
  id: string;
  title: string;
  type: string;
  independence_group: string;
  repository: string;
  date_recorded?: string;
  url?: string | null;
  local_file?: string | null;
  citation: string;
  verbatim?: string | null;
  translation?: string | null;
  quality?: string;
}

export interface Story {
  id: string;
  title: string;
  person_ids: string[];
  branch: string;
  era?: string;
  summary: string;
  body: string;
  source_ids: string[];
  image?: string | null;
}

export interface Mystery {
  id: string;
  person_id?: string;
  branch: string;
  title: string;
  question: string;
  priority: "high" | "medium" | "low";
  status: "open" | "resolved";
  for_relatives?: boolean;
  next_record?: string;
}

export interface BranchMeta {
  label: string;
  color: string;
  origin_clue: string;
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
  stats: {
    total_people: number;
    total_sources: number;
    total_stories: number;
    total_mysteries: number;
    searches_logged: number;
    pages_read: number;
  };
}
