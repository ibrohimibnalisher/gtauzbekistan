/** The exercises of the driving exam, in the order in which they are driven. */
export const EXERCISE_IDS = ['start', 'crossing', 'hill', 'corners', 'lights', 'slalom', 'junction', 'garage', 'rightTurn', 'railway', 'speed', 'emergency', 'parallel', 'leftTurn', 'finish'] as const;
export type ExerciseId = (typeof EXERCISE_IDS)[number];
