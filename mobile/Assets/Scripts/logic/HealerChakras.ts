// HealerChakras: the chakra content table. No scene access, no state.
// Colours are traditional chakra hues softened to pastel, so they glare less in a dark room.

export interface ChakraInfo {
  english: string;
  sanskrit: string;
  label: string;
  rgb: [number, number, number];
  chant: string;
  audioFile: string;
}

function mk(english: string, sanskrit: string, rgb: [number, number, number], chant: string, audioFile: string): ChakraInfo {
  return { english, sanskrit, label: english + " Chakra\n(" + sanskrit + ")", rgb, chant, audioFile };
}

export const CHAKRAS: ChakraInfo[] = [
  mk("Root", "Muladhara", [0.96, 0.42, 0.42], "LAM", "Chakra1Root.mp3"),
  mk("Sacral", "Svadhisthana", [0.98, 0.64, 0.32], "VAM", "Chakra2Sacral.mp3"),
  mk("Solar Plexus", "Manipura", [0.97, 0.87, 0.4], "RAM", "Chakra3SolarPlexus.mp3"),
  mk("Heart", "Anahata", [0.46, 0.86, 0.58], "YAM", "Chakra4Heart.mp3"),
  mk("Throat", "Vishuddha", [0.46, 0.68, 0.97], "HAM", "Chakra5Throat.mp3"),
  mk("Third Eye", "Ajna", [0.62, 0.54, 0.97], "OM", "Chakra6ThirdEye.mp3"),
  mk("Crown", "Sahasrara", [0.82, 0.64, 0.97], "AUM", "Chakra7Crown.mp3"),
];
