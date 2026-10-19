export type SectionCandidate = {
  user_id: string;
  full_name: string;
  full_name_ar?: string | null;
  full_name_en?: string | null;
  phone?: string | null;
};

export const normalizeCandidateSearch = (value: string) => value
  .normalize("NFKC")
  .toLocaleLowerCase("ar")
  .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
  .replace(/[أإآٱ]/g, "ا")
  .replace(/ة/g, "ه")
  .replace(/ى/g, "ي")
  .replace(/\s+/g, " ")
  .trim();

export function sectionCandidateName(candidate: SectionCandidate): string {
  return candidate.full_name_ar?.trim() || candidate.full_name?.trim() || candidate.full_name_en?.trim() || "متدرب";
}

export function findSectionCandidates<T extends SectionCandidate>(
  candidates: T[],
  memberIds: Iterable<string>,
  search: string,
): T[] {
  const members = new Set(memberIds);
  const terms = normalizeCandidateSearch(search).split(" ").filter(Boolean);
  return candidates.filter((candidate) => {
    if (members.has(candidate.user_id)) return false;
    const fields = [candidate.full_name_ar, candidate.full_name_en, candidate.full_name, candidate.phone]
      .map((value) => normalizeCandidateSearch(value || ""));
    return fields.some((field) => terms.every((term) => field.includes(term)));
  });
}