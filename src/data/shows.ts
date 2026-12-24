// What Michael went to, newest year only for now. `check` marks the ones still to be confirmed before /shows is linked.

export interface Night {
  date: string
  name: string
  venue: string
  check?: boolean
}

export const year = 2026

export const music: Night[] = [
  { date: 'Jan 24', name: 'Seahaven', venue: 'Teragram Ballroom', check: true },
  { date: 'Feb 13', name: 'GUV', venue: 'Constellation Room' },
  { date: 'Feb 19-20', name: 'Seahaven', venue: 'New York' },
  { date: 'Mar 3', name: 'As Cities Burn', venue: 'The Glass House, Pomona' },
  { date: 'Apr 8', name: 'Bay Faction / NUFFER', venue: 'Oblivion', check: true },
  { date: 'Apr 9', name: 'Bruce Springsteen & the E Street Band', venue: 'Kia Forum' },
  { date: 'Apr 26', name: 'Death Lens', venue: 'Zebulon' },
  { date: 'Apr 28', name: 'hey, nothing', venue: 'Brain Dead Studios', check: true },
  { date: 'May 1', name: 'PUP', venue: 'Oblivion', check: true },
  { date: 'Aug 13', name: 'RÜFÜS DU SOL', venue: 'Kia Forum' },
  { date: 'Aug 22', name: 'Andrew McMahon / Three Pianos', venue: 'Long Beach Amphitheater' },
  { date: 'Sep 11', name: 'Fiddlehead', venue: 'Globe Theatre' },
  { date: 'Sep 17', name: 'Circa Survive', venue: 'Philadelphia' },
  { date: 'Oct 21', name: 'My Chemical Romance', venue: 'Hollywood Bowl' },
  { date: 'Oct 22', name: 'Free Throw & Microwave', venue: 'The Glass House, Pomona' },
  { date: 'Oct 24', name: 'JAY-Z30', venue: 'SoFi Stadium', check: true },
  { date: 'Nov 1', name: 'Phoebe Bridgers', venue: 'Intuit Dome' },
  { date: 'Nov 5', name: 'Medium Build', venue: 'The Bellwether', check: true },
  { date: 'Nov 7', name: 'Jimmy Eat World + The Format', venue: 'Hollywood Bowl' },
  { date: 'Nov 9', name: 'Dashboard Confessional', venue: 'Troubadour' },
  { date: 'Nov 22', name: 'Joyce Manor', venue: 'Neon City Festival, Las Vegas' },
  { date: 'Dec 5', name: 'Fireworks', venue: 'Echoplex' },
  { date: 'Dec 14', name: 'Gracie Abrams', venue: 'Kia Forum' },
  { date: 'Dec 17', name: 'Set Your Goals', venue: 'The Regent Theater' },
]

export const comedy: Night[] = [
  { date: 'May 8', name: 'John Mulaney', venue: 'Hollywood Bowl' },
  { date: 'Aug 6', name: 'Comedy Cellar', venue: 'Village Underground, New York', check: true },
  { date: 'Dec 9', name: 'Chad & JT Go Deep', venue: 'The Venice West', check: true },
  { date: 'Dec 11', name: 'We Wish You a Silly Spoofmas', venue: 'Playhouse Masterpieces, The Elysian Theater', check: true },
]

export const games: Night[] = [
  { date: 'Jan 1', name: 'Rose Bowl Game', venue: 'Rose Bowl' },
  { date: 'Jan 4', name: 'Rams vs Cardinals', venue: 'SoFi Stadium', check: true },
  { date: 'Feb 22', name: 'LAFC vs Inter Miami', venue: 'LA Memorial Coliseum' },
  { date: 'Apr 13', name: 'Dodgers', venue: 'Dodger Stadium', check: true },
  { date: 'Apr 20', name: 'Blue Jays at Angels', venue: 'Angel Stadium', check: true },
  { date: 'May 13', name: 'Dodgers', venue: 'Dodger Stadium', check: true },
  { date: 'Jul 3', name: 'Blue Jays at Mariners', venue: 'T-Mobile Park', check: true },
  { date: 'Jul 4', name: 'Blue Jays at Mariners', venue: 'T-Mobile Park', check: true },
  { date: 'Jul 22', name: 'Rays at Blue Jays', venue: 'Rogers Centre', check: true },
  { date: 'Aug 7', name: 'Blue Jays at Phillies', venue: 'Citizens Bank Park', check: true },
  { date: 'Sep 7', name: 'Sacramento baseball', venue: 'Sutter Health Park' },
  { date: 'Nov 21', name: 'USC vs Maryland', venue: 'LA Memorial Coliseum', check: true },
  { date: 'Nov 28', name: 'USC vs UCLA', venue: 'Rose Bowl' },
]
