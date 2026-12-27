// Everything Michael went to in 2026. Dates run in order; the page works out the totals.

export interface Night {
  date: string
  name: string
  venue: string
  /** Support acts, as billed. */
  with?: string[]
  /** Arena and stadium nights, listed after the rest. */
  arena?: true
}

export const year = 2026

export const music: Night[] = [
  { date: 'Jan 21', name: 'Seahaven', venue: 'The Observatory, Santa Ana', with: ['Midrift', 'Death Lens', "Crossing i's Dotting t's"] },
  { date: 'Jan 24', name: 'Seahaven', venue: 'Teragram Ballroom', with: ['Commoner', 'GARZI'] },
  { date: 'Feb 4', name: 'Seahaven', venue: 'Racket, New York', with: ['Flycatcher', 'SPIN'] },
  { date: 'Feb 13', name: 'GUV', venue: 'Constellation Room', with: ['Heavenward'] },
  { date: 'Feb 20', name: 'Mat Kerekes', venue: 'The Roxy', with: ['Shallow Alcove', 'Beeson'] },
  { date: 'Mar 3', name: 'Emery + As Cities Burn', venue: 'The Glass House, Pomona', with: ['The Classic Crime'] },
  { date: 'Mar 21', name: 'The Wonder Years', venue: 'The Belasco', with: ['Knuckle Puck', 'Initiate'] },
  { date: 'Mar 29', name: 'Microwave', venue: 'The Wiltern', with: ['Anthony Green', 'HUNNY', 'Slow Joy'] },
  { date: 'Apr 8', name: 'Bay Faction / NUFFER', venue: 'Oblivion' },
  { date: 'Apr 9', name: 'Bruce Springsteen & the E Street Band', venue: 'Kia Forum', arena: true },
  { date: 'Apr 26', name: 'Death Lens', venue: 'Zebulon', with: ['Cosmic Joke'] },
  { date: 'Apr 27', name: 'Citizen', venue: 'Oblivion' },
  { date: 'Apr 28', name: 'hey, nothing', venue: 'Brain Dead Studios' },
  { date: 'May 1', name: 'PUP', venue: 'Oblivion', with: ['New Misphoria'] },
  { date: 'May 2', name: 'Basement', venue: "Milky's", with: ['16 Underground'] },
  { date: 'Aug 4', name: 'J. Cole', venue: 'Madison Square Garden, New York', arena: true },
  { date: 'Aug 13', name: 'RÜFÜS DU SOL', venue: 'Kia Forum', arena: true },
  { date: 'Aug 22', name: 'Andrew McMahon / Three Pianos', venue: 'Long Beach Amphitheater', with: ['Something Corporate', "Jack's Mannequin"] },
  { date: 'Sep 11', name: 'Fiddlehead', venue: 'Globe Theatre', with: ['Pity Sex', 'Febuary', 'Purest Form'] },
  { date: 'Sep 19', name: 'Phantom Planet + Arkells', venue: 'Pacific Electric' },
  { date: 'Oct 21', name: 'My Chemical Romance', venue: 'Hollywood Bowl' },
  { date: 'Oct 22', name: 'Free Throw & Microwave', venue: 'The Glass House, Pomona', with: ['Carly Cosgrove', 'Flycatcher'] },
  { date: 'Oct 24', name: 'JAY-Z30', venue: 'SoFi Stadium', arena: true },
  { date: 'Nov 1', name: 'Phoebe Bridgers', venue: 'Intuit Dome', arena: true },
  { date: 'Nov 5', name: 'Medium Build', venue: 'The Bellwether', with: ['The Scratch'] },
  { date: 'Nov 7', name: 'Jimmy Eat World + The Format', venue: 'Hollywood Bowl', with: ['The Linda Lindas'] },
  { date: 'Nov 8', name: 'Hit The Lights', venue: 'Lodge Room', with: ['Forever Came Calling', 'Fox Royale'] },
  { date: 'Nov 9', name: 'Dashboard Confessional', venue: 'Troubadour' },
  { date: 'Nov 11', name: 'Turnover', venue: 'The Regent Theater', with: ['Nothing', 'Trauma Ray'] },
  { date: 'Nov 22', name: 'Joyce Manor', venue: 'Neon City Festival, Las Vegas' },
  { date: 'Dec 5', name: 'Fireworks', venue: 'Echoplex', with: ['Stateside', 'Holy Blade'] },
  { date: 'Dec 14', name: 'Gracie Abrams', venue: 'Kia Forum', arena: true },
  { date: 'Dec 17', name: 'Set Your Goals', venue: 'The Regent Theater', with: ['I Am The Avalanche', 'Doomsday', 'Bad World', 'Giveaway'] },
]

export const scene = music.filter((n) => !n.arena)
export const arenas = music.filter((n) => n.arena)

export const comedy: Night[] = [
  { date: 'Jan 30', name: 'Fred Armisen', venue: 'Playlist, Live at Permanent Records Roadhouse' },
  { date: 'May 8', name: 'John Mulaney', venue: 'Hollywood Bowl' },
  { date: 'Aug 6', name: 'Comedy Cellar', venue: 'Village Underground, New York' },
  { date: 'Dec 9', name: 'Chad & JT Go Deep', venue: 'The Venice West' },
  { date: 'Dec 11', name: 'We Wish You a Silly Spoofmas', venue: 'Playhouse Masterpieces, The Elysian Theater' },
]

export const otherGames: Night[] = [
  { date: 'Jan 1', name: 'Rose Bowl Game', venue: 'Rose Bowl' },
  { date: 'Jan 4', name: 'Rams vs Cardinals', venue: 'SoFi Stadium' },
  { date: 'Feb 22', name: 'LAFC vs Inter Miami', venue: 'LA Memorial Coliseum' },
  { date: 'Nov 21', name: 'USC vs Maryland', venue: 'LA Memorial Coliseum' },
  { date: 'Nov 28', name: 'USC vs UCLA', venue: 'Rose Bowl' },
]

export interface Game {
  date: string
  away: [team: string, runs: number]
  home: [team: string, runs: number]
  park: string
}

export const baseball: Game[] = [
  { date: 'Mar 30', away: ['Guardians', 4], home: ['Dodgers', 2], park: 'Dodger Stadium' },
  { date: 'Apr 1', away: ['Guardians', 4], home: ['Dodgers', 1], park: 'Dodger Stadium' },
  { date: 'Apr 13', away: ['Mets', 0], home: ['Dodgers', 4], park: 'Dodger Stadium' },
  { date: 'Apr 20', away: ['Blue Jays', 5], home: ['Angels', 2], park: 'Angel Stadium' },
  { date: 'May 12', away: ['Giants', 6], home: ['Dodgers', 2], park: 'Dodger Stadium' },
  { date: 'May 27', away: ['Rockies', 1], home: ['Dodgers', 4], park: 'Dodger Stadium' },
  { date: 'Jun 15', away: ['Rays', 3], home: ['Dodgers', 4], park: 'Dodger Stadium' },
  { date: 'Jun 21', away: ['Orioles', 12], home: ['Dodgers', 1], park: 'Dodger Stadium' },
  { date: 'Jul 3', away: ['Blue Jays', 2], home: ['Mariners', 0], park: 'T-Mobile Park' },
  { date: 'Jul 4', away: ['Blue Jays', 0], home: ['Mariners', 11], park: 'T-Mobile Park' },
  { date: 'Jul 5', away: ['Padres', 5], home: ['Dodgers', 2], park: 'Dodger Stadium' },
  { date: 'Jul 8', away: ['Rockies', 3], home: ['Dodgers', 4], park: 'Dodger Stadium' },
  { date: 'Jul 22', away: ['Rays', 4], home: ['Blue Jays', 2], park: 'Rogers Centre' },
  { date: 'Aug 7', away: ['Blue Jays', 5], home: ['Phillies', 4], park: 'Citizens Bank Park' },
  { date: 'Aug 12', away: ['Royals', 2], home: ['Dodgers', 4], park: 'Dodger Stadium' },
  { date: 'Sep 1', away: ['Cardinals', 13], home: ['Dodgers', 8], park: 'Dodger Stadium' },
  { date: 'Sep 7', away: ['Blue Jays', 5], home: ['Athletics', 6], park: 'Sutter Health Park' },
  { date: 'Oct 11', away: ['Dodgers', 1], home: ['Brewers', 2], park: 'American Family Field' },
  { date: 'Oct 12', away: ['Dodgers', 4], home: ['Brewers', 7], park: 'American Family Field' },
]

const played = (team: string) => baseball.filter((g) => g.away[0] === team || g.home[0] === team)

/** Wins and losses for one team, counting only the games Michael was at. */
export function record(team: string) {
  const all = played(team)
  const won = all.filter((g) => (g.away[1] > g.home[1] ? g.away : g.home)[0] === team).length
  return { won, lost: all.length - won, parks: new Set(all.map((g) => g.park)).size }
}

export const parks = new Set(baseball.map((g) => g.park)).size
export const total = music.length + comedy.length + otherGames.length + baseball.length
