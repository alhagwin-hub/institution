import { expect, it } from "vitest";
import { findSectionCandidates, sectionCandidateName } from "./sectionCandidates";

const fatemah = {
  user_id: "fatemah", full_name: "فاطمه محمد صميلي", full_name_ar: "فاطمه محمد صميلي",
  full_name_en: "Fatemah Mohamed somialy", phone: "0550000000", user_type: "visitor",
};

it("finds registered visitors despite Arabic name spelling differences", () => {
  expect(findSectionCandidates([fatemah], [], "فاطمة صميلي")).toEqual([fatemah]);
});
it("finds a registered learner by English name or phone", () => {
  expect(findSectionCandidates([fatemah], [], "FATEMAH somialy")).toEqual([fatemah]);
  expect(findSectionCandidates([fatemah], [], "0550000000")).toEqual([fatemah]);
});
it("excludes only members of the selected section", () => {
  expect(findSectionCandidates([fatemah], ["fatemah"], "")).toEqual([]);
  expect(findSectionCandidates([fatemah], ["other-student"], "")).toEqual([fatemah]);
});
it("reads back the learner name when only the English name is available", () => {
  expect(sectionCandidateName({ user_id: "new", full_name: "", full_name_en: "Fatemah Mohamed somialy" })).toBe("Fatemah Mohamed somialy");
});