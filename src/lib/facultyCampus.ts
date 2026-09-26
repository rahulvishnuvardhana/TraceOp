// Campus classification for NEU faculty, shipped as a code-side map (faculty_directory
// has no campus column and we can't run DDL from the CLI). Source: the Khoury people
// directory's per-campus listings, harvested across ALL pages of every campus filter
// (scraped 2026-09-26). Anyone NOT listed at a satellite — including all COE faculty —
// defaults to Boston, the main campus. Only people with a satellite appointment are
// listed here; genuine Boston+satellite duals carry Boston too (so they show under
// both). Multi-campus faculty are fully supported (they carry every tag).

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

add('Boston', ['Hari Palani', 'Lace Padilla', 'Thea Celestine'])
add('Seattle', ['Adrienne Slaughter', 'Alexander Lash', 'Andrew Jelani', 'Arasu Narayan', 'Austin Escalera', 'Austin Jorgensen', 'Brian Cross', 'Bruce Chhay', 'Bruce Maxwell', 'Chris Geeng', 'Divya Chaudhary', 'Elise Dibble', 'Everaldo Marques de Aguiar Junior', 'Florin Bidian', 'Geoffrey Phipps', 'Greg Valcourt', 'Hyonho Lee', 'Ian Gorton', 'Iuri DaSilva', 'Maral Azizi', 'Mark Bonicillo', 'Megan Winter', 'Niharika Singh', 'Oscar Veliz', 'Richard Cobbe', 'Rushil Khurana', 'Sarita Singh', 'Shanu Sushmita', 'Steve Shafer', 'Tamara Bonaci', 'Therapon (Theo) Skoteiniotis', 'Timothy Greer', 'Tony Mullen', 'Vishal Rajpal', 'Yifan Hu', 'Zhifeng Sun'])
add('Silicon Valley', ['Aditya Mishra', 'Aida Sharif Rohani', 'Akram Bayat', 'Alvaro Monge', 'Brandon Watanabe', 'Eunji Lee', 'Ilmi Yoon', 'Jeongkyu Lee', 'Jiaji Huang', 'John Alexis Guerra Gomez', 'Karl Ni', 'Kenneth Church', 'Lama Hamandi', 'Lana Do', 'Lothar Narins', 'Mark Miller', 'Maryam Farahmand-Asil', 'Mina Park', 'Mohammad Toutiaee', 'Nadim Saad', 'Omar Alonso', 'Pamela Allen', 'Philip Gust', 'Prasad Saripalli', 'Rached Zantout', 'Rasika Bhalerao', 'Sherdil Niyaz', 'Shivakumar Mathapathi', 'Smruthi Mukund', 'Tehmina Amjad', 'Tori Bowser', 'Vikrant Nanda', 'Zhuoqun Cheng'])
add('Vancouver', ['Aanchan Mohan', 'Aaron Hunter', 'Amy Smith', 'Bethany Edmunds', 'Dennis Chenard', 'Elif Emiroglu', 'Hazra Imran', 'Ildar Akhmetov', 'Jack Thomas', 'Juancho Buchanan', 'Lino Coria Mendoza', 'Logan Schmidt', 'Mahya Payamshad', 'Maryam Tanha', 'Neda Changizi', 'Parsa Rajabi', 'Richard Hoshino', 'Ryan M. Rad', 'Saeed Yazdanian', 'Timothy Edmunds', 'Yvonne Coady'])
add('Oakland', ['Akram Bayat', 'Alexandra To', 'Almudena Konrad', 'Alvaro Monge', 'David Ayman Shamma', 'Ellen Spertus', 'Jessica Staddon', 'John Alexis Guerra Gomez', 'Lace Padilla', 'Maryam Farahmand-Asil', 'Melanie Tory', 'Miguel Fuentes-Cabrera', 'Rasika Bhalerao', 'Susan Wang', 'Thea Celestine'])
add('Arlington', ['Brinn Strenger', 'Dan VanBelleghem', 'Elizabeth (Beth) Hawthorne', 'Huihui Wang', 'Katherine Socha', 'Madison Barton', 'Paul Tymann', 'Thea Celestine', 'Youna Jung'])
add('Portland', ['Alan Jamieson', 'Brianna Dym', 'Caley Presby', 'Clifton Forlines', 'Daniel Graziano', 'Gary Cantrell', 'Ghanahshyam Kshirsagar', 'Hari Palani', 'James (Jim) Sheldon', 'Jonathan Mwaura', 'Lane Harrison', 'Lindsay Jamieson', 'Mahsan Nourani', 'Manish Sharma', 'Marcus Sherman', 'Michael Correll', 'Michaela Gill', 'Molly Domino', 'Philip Bogden', 'Philip Mathieu', 'Prashant Mittal', 'Raimond Winslow', 'Ryan Bockmon', 'Samantha LeBlanc', 'Sandy Ganzell', 'Scott Valcourt', 'Shira Michel', 'Tala Talaei Khoei', 'Usama Fayyad', 'Wes Viles'])
add('Miami', ['Gabriela Gongora-Svartzman', 'Jia Zhu', 'Thea Celestine'])
add('London', ['Andreia Sofia Teixeira'])
add('New York City', ['Jeongkyu Lee'])

/** Campuses a faculty member is available at. Defaults to Boston (the main campus). */
export function campusesFor(name: string): Campus[] {
  const sat = SATELLITE[norm(name)]
  return sat && sat.length ? sat : ['Boston']
}
