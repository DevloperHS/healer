// FocusOrbChakras.ts
// Owns: brief-dictated chakra content table (names, orb colors, tone Hz, tone asset).
// Must not: touch the scene or hold state.
// Colours are the traditional chakra hues softened to pastel (less glare in dark rooms, still readable in bright ones).

export interface ChakraInfo {
    english: string;
    sanskrit: string;
    label: string;
    color: vec4;
    toneHz: number;
    toneAsset: string;
}

function mk(english: string, sanskrit: string, r: number, g: number, b: number, hz: number, asset: string): ChakraInfo {
    return { english, sanskrit, label: english + " Chakra\n(" + sanskrit + ")", color: new vec4(r, g, b, 1), toneHz: hz, toneAsset: asset };
}

export const CHAKRAS: ChakraInfo[] = [
    mk("Root", "Muladhara", 0.96, 0.42, 0.42, 396, "ChakraFull1Root.mp3"),
    mk("Sacral", "Svadhisthana", 0.98, 0.64, 0.32, 417, "ChakraFull2Sacral.mp3"),
    mk("Solar Plexus", "Manipura", 0.97, 0.87, 0.4, 528, "ChakraFull3SolarPlexus.mp3"),
    mk("Heart", "Anahata", 0.46, 0.86, 0.58, 639, "ChakraFull4Heart.mp3"),
    mk("Throat", "Vishuddha", 0.46, 0.68, 0.97, 741, "ChakraFull5Throat.mp3"),
    mk("Third Eye", "Ajna", 0.62, 0.54, 0.97, 852, "ChakraFull6ThirdEye.mp3"),
    mk("Crown", "Sahasrara", 0.82, 0.64, 0.97, 963, "ChakraFull7Crown.mp3"),
];
