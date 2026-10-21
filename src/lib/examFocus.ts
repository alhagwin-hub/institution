// System pickers (file chooser, microphone prompt) can hide the exam page on phones.
// These are legitimate exam actions and must not count as leaving the exam.
let pickerUntil = 0;

export const allowExamSystemPicker = (ms = 120_000) => { pickerUntil = Date.now() + ms; };
export const endExamSystemPicker = () => { pickerUntil = 0; };
export const isExamSystemPickerActive = () => Date.now() < pickerUntil;
