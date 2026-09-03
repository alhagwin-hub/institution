import { nav } from "./nav";
import { common } from "./common";
import { home } from "./home";
import { courses } from "./courses";
import { about } from "./about";
import { services } from "./services";
import { contact } from "./contact";
import { enroll } from "./enroll";
import { payment } from "./payment";
import { student } from "./student";
import { legal } from "./legal";
import { admin } from "./admin";
import { assistant } from "./assistant";

const modules = [nav, common, home, courses, about, services, contact, enroll, payment, student, legal, admin, assistant];

export const dict = {
  ar: Object.assign({}, ...modules.map((m) => m.ar)) as Record<string, string>,
  en: Object.assign({}, ...modules.map((m) => m.en)) as Record<string, string>,
};
