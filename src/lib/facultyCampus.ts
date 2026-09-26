// Campus classification for NEU faculty, shipped as a code-side map (faculty_directory
// has no campus column and we can't run DDL from the CLI). Source: the Khoury people
// directory's per-campus listings (scraped 2026-09-26). Anyone NOT listed at a
// satellite — including all COE faculty — defaults to Boston, the main campus.
// Best-effort: a few satellite faculty on later directory pages may be missing and
// will show under Boston. Multi-campus faculty are supported (they carry every tag).

export const CAMPUSES = [
  'Boston', 'Seattle', 'Silicon Valley', 'Vancouver', 'Oakland',
  'Arlington', 'Portland', 'Miami', 'London', 'New York City',
] as const
export type Campus = (typeof CAMPUSES)[number]

function norm(s: string): string {
  return (s || '')
    .replace(/\([^)]*\)/g, ' ')      // drop "(Beth)" style nicknames
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')       // drop punctuation, initials' dots, etc.
    .replace(/\s+/g, ' ')
    .trim()
}

const SATELLITE: Record<string, Campus[]> = {}
function add(campus: Campus, names: string[]) {
  for (const n of names) {
    const k = norm(n)
    if (!k) continue
    ;(SATELLITE[k] ??= [])
    if (!SATELLITE[k].includes(campus)) SATELLITE[k].push(campus)
  }
}

add('Seattle', ['Everaldo Marques de Aguiar Junior', 'Maral Azizi', 'Florin Bidian', 'Tamara Bonaci', 'Mark Bonicillo', 'Divya Chaudhary', 'Bruce Chhay', 'Richard Cobbe', 'Brian Cross', 'Iuri DaSilva', 'Elise Dibble', 'Austin Escalera', 'Chris Geeng', 'Ian Gorton', 'Timothy Greer', 'Yifan Hu'])
add('Silicon Valley', ['Akram Bayat', 'Pamela Allen', 'Omar Alonso', 'Tehmina Amjad', 'Rasika Bhalerao', 'Tori Bowser', 'Zhuoqun Cheng', 'Kenneth Church', 'Lana Do', 'Maryam Farahmand-Asil', 'John Alexis Guerra Gomez', 'Philip Gust', 'Lama Hamandi', 'Jiaji Huang', 'Eunji Lee', 'Jeongkyu Lee'])
add('Vancouver', ['Ildar Akhmetov', 'Juancho Buchanan', 'Neda Changizi', 'Dennis Chenard', 'Yvonne Coady', 'Lino Coria Mendoza', 'Bethany Edmunds', 'Timothy Edmunds', 'Elif Emiroglu', 'Richard Hoshino', 'Aaron Hunter', 'Hazra Imran', 'Aanchan Mohan', 'Mahya Payamshad', 'Ryan M. Rad', 'Parsa Rajabi'])
add('Oakland', ['Akram Bayat', 'Rasika Bhalerao', 'Thea Celestine', 'Maryam Farahmand-Asil', 'Miguel Fuentes-Cabrera', 'John Alexis Guerra Gomez', 'Almudena Konrad', 'Alvaro Monge', 'Lace Padilla', 'David Ayman Shamma', 'Ellen Spertus', 'Jessica Staddon', 'Alexandra To', 'Melanie Tory', 'Susan Wang'])
add('Arlington', ['Madison Barton', 'Thea Celestine', 'Elizabeth (Beth) Hawthorne', 'Youna Jung', 'Katherine Socha', 'Brinn Strenger', 'Paul Tymann', 'Dan VanBelleghem', 'Huihui Wang'])
add('Portland', ['Ryan Bockmon', 'Philip Bogden', 'Gary Cantrell', 'Michael Correll', 'Molly Domino', 'Brianna Dym', 'Usama Fayyad', 'Clifton Forlines', 'Sandy Ganzell', 'Michaela Gill', 'Daniel Graziano', 'Lane Harrison', 'Alan Jamieson', 'Lindsay Jamieson', 'Tala Talaei Khoei', 'Ghanahshyam Kshirsagar'])
add('Miami', ['Thea Celestine', 'Gabriela Gongora-Svartzman', 'Jia Zhu'])
add('London', ['Andreia Sofia Teixeira'])
add('New York City', ['Jeongkyu Lee'])

/** Campuses a faculty member is available at. Defaults to Boston (the main campus). */
export function campusesFor(name: string): Campus[] {
  const sat = SATELLITE[norm(name)]
  return sat && sat.length ? sat : ['Boston']
}
