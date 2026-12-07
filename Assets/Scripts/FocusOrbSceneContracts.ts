// FocusOrbSceneContracts.ts
// Owns: stable SceneObject names and asset paths shared by bootstrap / LEAF / scripts.
// Must not: hold state or touch the scene.

export const FOCUSORB_NAMES = {
    root: "FocusOrbRoot",
    orb: "Orb",
    uiRoot: "FocusOrbUIRoot",
    leftArrow: "LeftArrowButton",
    rightArrow: "RightArrowButton",
    timerOption10: "TimerOption10",
    timerOption25: "TimerOption25",
    timerOption30: "TimerOption30",
    timerConfirm: "TimerConfirmButton",
    progressBar: "ProgressBar",
    instructionText: "InstructionText",
    chakraLabel: "ChakraLabel",
    leaderLine: "LeaderLine",
    confetti: "Confetti",
};

export const FOCUSORB_ASSETS = {
    sfxDir: "Assets/GeneratedSFX/",
    chakraTones: [
        "ChakraFull1Root.mp3", "ChakraFull2Sacral.mp3", "ChakraFull3SolarPlexus.mp3",
        "ChakraFull4Heart.mp3", "ChakraFull5Throat.mp3", "ChakraFull6ThirdEye.mp3", "ChakraFull7Crown.mp3",
    ],
    clap: "Applause.mp3",
    pinchChime: "BubblePop.wav",
    backgroundMusic: "BackgroundMusic_Healing.mp3",
    iconsDir: "Assets/Icons/",
};
