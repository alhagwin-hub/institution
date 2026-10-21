import { afterEach, describe, expect, it, vi } from "vitest";
import { allowExamSystemPicker, endExamSystemPicker, isExamSystemPickerActive } from "@/lib/examFocus";
import { microphoneErrorMessage } from "@/components/common/TaskMedia";

afterEach(() => { endExamSystemPicker(); vi.useRealTimers(); });

describe("exam system pickers", () => {
  it("does not count leaving while the microphone or file picker is open", () => {
    allowExamSystemPicker(30_000);
    expect(isExamSystemPickerActive()).toBe(true);
  });
  it("counts leaving again once the picker window expires", () => {
    vi.useFakeTimers();
    allowExamSystemPicker(30_000);
    vi.advanceTimersByTime(30_001);
    expect(isExamSystemPickerActive()).toBe(false);
  });
  it("counts leaving again as soon as the picker closes", () => {
    allowExamSystemPicker();
    endExamSystemPicker();
    expect(isExamSystemPickerActive()).toBe(false);
  });
});

describe("microphone refusal", () => {
  it("tells the student how to allow the microphone when the browser denies it", () => {
    expect(microphoneErrorMessage({ name: "NotAllowedError" })).toContain("اسمحي للموقع");
  });
});
