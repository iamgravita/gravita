// The places GRAVITA travels through. Every region after the opening is a real
// photograph; the credit lines are required by the image licence (CC BY 4.0).
//   wide / tall   where it hangs behind the artwork: [x, y, z, size, turn]
//                 x points to the artwork's side
//   depth         how far bright gas stands out from dark gas
//   core          for galaxies, how much the centre swells toward you
const W = 'https://esawebb.org/images/';
export const SKIES = {
  ring: { name: 'Ring Nebula', far: '2,500 light years from Earth', url: W + 'weic2320b/', credit: 'ESA/Webb, NASA, CSA, M. Barlow, N. Cox, R. Wesson',
    size: [1, 1.014], wide: [190, 4, -600, 1010, 0], tall: [0, 128, -640, 690, 1.5708], depth: .10, light: 1.0 },
  dancer: { file: 'n1566', name: 'NGC 1566', far: '60 million light years from Earth', url: W + 'weic2403j/', credit: 'NASA, ESA, CSA, STScI, J. Lee (STScI), T. Williams (Oxford), R. Chandar (UToledo), D. Calzetti (UMass), PHANGS Team',
    size: [1, 1.6287], wide: [-10, 34, -640, 640, 1.42], tall: [0, 118, -700, 660, 0], depth: .05, core: .08, light: 1.2, tilt: [-.08, .06] },
  supernova: { file: 'casa', name: 'Cassiopeia A', far: '11,000 light years from Earth', url: W + 'weic2311a/', credit: 'NASA, ESA, CSA, D. Milisavljevic (Purdue University), T. Temim (Princeton University), I. De Looze (UGent), J. DePasquale (STScI)',
    size: [1, 1.0015], wide: [176, 10, -600, 860, 0], tall: [0, 128, -640, 640, 0], depth: .12, light: 1.05 },
  cradle: { file: 'n602', name: 'NGC 602', far: '200,000 light years from Earth', url: W + 'weic2425a/', credit: 'ESA/Webb, NASA & CSA, P. Zeidler, E. Sabbi, A. Nota, M. Zamani (ESA/Webb)',
    size: [1.530, 1], wide: [120, 22, -620, 800, 0], tall: [40, 110, -680, 800, 0], depth: .09, soft: .8, light: 1.1 },
  cliffs: { name: 'Cosmic Cliffs, Carina Nebula', far: '7,600 light years from Earth', url: W + 'weic2205a/', credit: 'NASA, ESA, CSA, and STScI',
    size: [1.723, 1], wide: [60, -20, -640, 860, 0], tall: [0, 60, -700, 960, 0], depth: .10, light: .9 },
  tarantula: { file: 'taran', name: 'Tarantula Nebula', far: '161,000 light years from Earth', url: W + 'weic2212a/', credit: 'NASA, ESA, CSA, and STScI',
    size: [1.728, 1], wide: [60, 0, -640, 860, 0], tall: [0, 80, -700, 960, 0], depth: .11, light: .95 },
  spiral: { file: 'n5468', name: 'NGC 5468', far: '130 million light years from Earth', url: W + 'weic2408a/', credit: 'NASA, ESA, CSA, STScI, A. Riess (JHU/STScI)',
    size: [1, 1.007], wide: [4, 120, -640, 1040, .5], tall: [0, 190, -700, 930, 0], depth: .03, core: .05, light: 1.35, tilt: [-.30, .16] },
  phantom: { file: 'm74', name: 'Phantom Galaxy', far: '32 million light years from Earth', url: W + 'potm2208a/', credit: 'ESA/Webb, NASA & CSA, J. Lee and the PHANGS-JWST Team. Acknowledgement: J. Schmidt',
    size: [1.7485, 1], wide: [-22, 152, -640, 880, 0], tall: [30, 330, -700, 1000, 0], depth: .05, core: -.12, light: 1.1, tilt: [-.08, -.06] },
  earth: { name: 'Earth right now', far: 'lit by the real sun, over your part of the world', url: 'https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/', credit: 'NASA Earth Observatory. Blue Marble by Reto Stöckli; city lights by Joshua Stevens, using Suomi NPP VIIRS data from Miguel Román (NASA GSFC); live clouds: NOAA weather satellites, else a cloud map by Tom Patterson; weather: US National Weather Service' },
  station: { name: 'International Space Station', url: 'https://github.com/nasa/NASA-3D-Resources', credit: 'NASA, 3D model. Live position from CelesTrak orbit data' },
  field: { name: "Webb's First Deep Field", far: 'the distant galaxies and bright stars', url: W + 'weic2209a/', credit: 'NASA, ESA, CSA, and STScI' },
};
// regions you pass between songs, in order: [region, side, x, y, size, distance along the way, turn]
export const PASSING = [
  ['tarantula', 1, 420, -40, 900, .80, .5], ['phantom', -1, 430, 150, 520, .74, .3], ['tarantula', 1, 440, 60, 900, .76, 2.6],
  ['phantom', -1, 420, -130, 480, .74, 1.7], ['cliffs', 0, 0, -330, 1150, .70, 0], ['tarantula', -1, 460, 40, 900, .74, 3.4], ['phantom', 1, 360, 140, 620, .62, .9]];
