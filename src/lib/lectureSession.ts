export type LectureSession = { meet_url: string | null; is_live: boolean };

export interface LectureSessionStore {
  read: (sectionId: string) => Promise<LectureSession>;
  activate: (sectionId: string, previousUrl: string | null, newUrl: string) => Promise<boolean>;
}

// Only an explicit end makes a section eligible for a fresh room. Conditional
// activation ensures concurrent clicks reuse the first successfully saved room.
export async function getOrStartLecture(
  store: LectureSessionStore,
  sectionId: string,
  createRoom: () => string = () => `https://meet.jit.si/BBF-${crypto.randomUUID()}`,
): Promise<string> {
  for (let attempt = 0; attempt < 3; attempt++) {
    const session = await store.read(sectionId);
    if (session.is_live) {
      if (!session.meet_url || !/^https:\/\/meet\.jit\.si\//i.test(session.meet_url)) {
        throw new Error("رابط المحاضرة الجارية غير صالح؛ أنهِ المحاضرة قبل بدء محاضرة جديدة");
      }
      return session.meet_url;
    }
    const nextUrl = createRoom();
    if (await store.activate(sectionId, session.meet_url, nextUrl)) return nextUrl;
  }
  throw new Error("تغيرت حالة المحاضرة؛ حاول الدخول مرة أخرى");
}