import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

const exercises = [
  // CHEST
  { name: 'Bench Press', muscleGroup: 'Chest', equipment: 'Barbell', defaultSets: 4, defaultReps: 8, instructions: 'Lie on bench, grip bar slightly wider than shoulder width. Lower bar to chest, press back up.' },
  { name: 'Incline Bench Press', muscleGroup: 'Chest', equipment: 'Barbell', defaultSets: 3, defaultReps: 10, instructions: 'Set bench to 30-45 degrees. Press bar from upper chest upward.' },
  { name: 'Dumbbell Flyes', muscleGroup: 'Chest', equipment: 'Dumbbells', defaultSets: 3, defaultReps: 12, instructions: 'Lie flat, arc dumbbells out and down, then bring back together over chest.' },
  { name: 'Push-Ups', muscleGroup: 'Chest', equipment: 'Bodyweight', defaultSets: 3, defaultReps: 15, instructions: 'Keep body straight, lower chest to floor, push back up.' },
  { name: 'Cable Crossover', muscleGroup: 'Chest', equipment: 'Cable Machine', defaultSets: 3, defaultReps: 12, instructions: 'Set cables high, bring hands together in front of chest in arc motion.' },
  { name: 'Pec Deck Machine', muscleGroup: 'Chest', equipment: 'Machine', defaultSets: 3, defaultReps: 12, instructions: 'Sit upright, bring handles together squeezing chest.' },

  // BACK
  { name: 'Deadlift', muscleGroup: 'Back', equipment: 'Barbell', defaultSets: 4, defaultReps: 5, instructions: 'Stand with feet hip-width, hinge at hips and knees. Lift bar keeping back straight.' },
  { name: 'Pull-Ups', muscleGroup: 'Back', equipment: 'Bodyweight', defaultSets: 4, defaultReps: 8, instructions: 'Hang from bar with overhand grip, pull body up until chin clears bar.' },
  { name: 'Lat Pulldown', muscleGroup: 'Back', equipment: 'Cable Machine', defaultSets: 3, defaultReps: 12, instructions: 'Sit at machine, pull bar down to upper chest, control the return.' },
  { name: 'Barbell Row', muscleGroup: 'Back', equipment: 'Barbell', defaultSets: 4, defaultReps: 8, instructions: 'Bend at hips with slight knee bend, pull bar to lower chest keeping back straight.' },
  { name: 'Seated Cable Row', muscleGroup: 'Back', equipment: 'Cable Machine', defaultSets: 3, defaultReps: 12, instructions: 'Sit with feet on platform, pull handle to abdomen squeezing shoulder blades.' },
  { name: 'Single Arm Dumbbell Row', muscleGroup: 'Back', equipment: 'Dumbbells', defaultSets: 3, defaultReps: 10, instructions: 'Support yourself on bench, row dumbbell to hip keeping elbow close.' },

  // SHOULDERS
  { name: 'Overhead Press', muscleGroup: 'Shoulders', equipment: 'Barbell', defaultSets: 4, defaultReps: 8, instructions: 'Press bar from shoulder height straight overhead, keep core tight.' },
  { name: 'Lateral Raises', muscleGroup: 'Shoulders', equipment: 'Dumbbells', defaultSets: 3, defaultReps: 15, instructions: 'Raise dumbbells to side to shoulder height with slight elbow bend.' },
  { name: 'Front Raises', muscleGroup: 'Shoulders', equipment: 'Dumbbells', defaultSets: 3, defaultReps: 12, instructions: 'Raise dumbbells in front to shoulder height, alternate or together.' },
  { name: 'Face Pulls', muscleGroup: 'Shoulders', equipment: 'Cable Machine', defaultSets: 3, defaultReps: 15, instructions: 'Pull rope to face height, externally rotate shoulders at end of movement.' },
  { name: 'Arnold Press', muscleGroup: 'Shoulders', equipment: 'Dumbbells', defaultSets: 3, defaultReps: 12, instructions: 'Start with palms facing you, rotate to press overhead.' },

  // BICEPS
  { name: 'Barbell Curl', muscleGroup: 'Biceps', equipment: 'Barbell', defaultSets: 3, defaultReps: 10, instructions: 'Stand with barbell, curl to shoulder height keeping elbows at sides.' },
  { name: 'Dumbbell Curl', muscleGroup: 'Biceps', equipment: 'Dumbbells', defaultSets: 3, defaultReps: 12, instructions: 'Curl dumbbells alternately or together, supinate wrist at top.' },
  { name: 'Hammer Curl', muscleGroup: 'Biceps', equipment: 'Dumbbells', defaultSets: 3, defaultReps: 12, instructions: 'Keep palms facing each other throughout curl movement.' },
  { name: 'Preacher Curl', muscleGroup: 'Biceps', equipment: 'Barbell', defaultSets: 3, defaultReps: 10, instructions: 'Rest arms on pad, curl bar from extended position to shoulder height.' },
  { name: 'Cable Curl', muscleGroup: 'Biceps', equipment: 'Cable Machine', defaultSets: 3, defaultReps: 12, instructions: 'Curl cable from low position keeping constant tension.' },

  // TRICEPS
  { name: 'Tricep Dips', muscleGroup: 'Triceps', equipment: 'Bodyweight', defaultSets: 3, defaultReps: 12, instructions: 'Lower body between bars, keep elbows close, press back up.' },
  { name: 'Skull Crushers', muscleGroup: 'Triceps', equipment: 'Barbell', defaultSets: 3, defaultReps: 10, instructions: 'Lie on bench, lower bar to forehead, extend arms back up.' },
  { name: 'Tricep Pushdown', muscleGroup: 'Triceps', equipment: 'Cable Machine', defaultSets: 3, defaultReps: 12, instructions: 'Push rope or bar down extending arms, keep elbows at sides.' },
  { name: 'Overhead Tricep Extension', muscleGroup: 'Triceps', equipment: 'Dumbbells', defaultSets: 3, defaultReps: 12, instructions: 'Hold dumbbell overhead, lower behind head, extend arms back up.' },
  { name: 'Close Grip Bench Press', muscleGroup: 'Triceps', equipment: 'Barbell', defaultSets: 3, defaultReps: 10, instructions: 'Grip bar shoulder-width, lower to chest with elbows close to body.' },

  // LEGS
  { name: 'Squat', muscleGroup: 'Legs', equipment: 'Barbell', defaultSets: 4, defaultReps: 8, instructions: 'Bar on upper back, feet shoulder-width. Squat until thighs parallel, drive through heels.' },
  { name: 'Romanian Deadlift', muscleGroup: 'Legs', equipment: 'Barbell', defaultSets: 3, defaultReps: 10, instructions: 'Hinge at hips pushing them back, lower bar down legs, return to standing.' },
  { name: 'Leg Press', muscleGroup: 'Legs', equipment: 'Machine', defaultSets: 4, defaultReps: 12, instructions: 'Press platform away from body, lower until 90 degrees, press back up.' },
  { name: 'Lunges', muscleGroup: 'Legs', equipment: 'Dumbbells', defaultSets: 3, defaultReps: 12, instructions: 'Step forward, lower back knee toward ground, push back to start.' },
  { name: 'Leg Curl', muscleGroup: 'Legs', equipment: 'Machine', defaultSets: 3, defaultReps: 12, instructions: 'Curl weight toward glutes squeezing hamstrings at top.' },
  { name: 'Leg Extension', muscleGroup: 'Legs', equipment: 'Machine', defaultSets: 3, defaultReps: 15, instructions: 'Extend legs to full extension, squeeze quads at top.' },
  { name: 'Calf Raises', muscleGroup: 'Legs', equipment: 'Machine', defaultSets: 4, defaultReps: 15, instructions: 'Rise up onto toes, pause at top, lower fully.' },
  { name: 'Hack Squat', muscleGroup: 'Legs', equipment: 'Machine', defaultSets: 4, defaultReps: 10, instructions: 'Lower until thighs are parallel, drive through heels to extend.' },

  // CORE
  { name: 'Plank', muscleGroup: 'Core', equipment: 'Bodyweight', defaultSets: 3, defaultReps: 1, instructions: 'Hold straight body position on forearms and toes. Time-based.' },
  { name: 'Crunches', muscleGroup: 'Core', equipment: 'Bodyweight', defaultSets: 3, defaultReps: 20, instructions: 'Lie on back, curl shoulders toward hips squeezing abs.' },
  { name: 'Russian Twists', muscleGroup: 'Core', equipment: 'Bodyweight', defaultSets: 3, defaultReps: 20, instructions: 'Sit leaning back at 45 degrees, rotate side to side.' },
  { name: 'Hanging Leg Raises', muscleGroup: 'Core', equipment: 'Bar', defaultSets: 3, defaultReps: 12, instructions: 'Hang from bar, raise legs to parallel or higher.' },
  { name: 'Ab Wheel Rollout', muscleGroup: 'Core', equipment: 'Ab Wheel', defaultSets: 3, defaultReps: 10, instructions: 'Roll wheel out from kneeling position, return without back sagging.' },

  // CARDIO
  { name: 'Running', muscleGroup: 'Cardio', equipment: 'Treadmill', defaultSets: 1, defaultReps: 1, instructions: 'Steady state or interval cardio. Track in time or distance.' },
  { name: 'Cycling', muscleGroup: 'Cardio', equipment: 'Bike', defaultSets: 1, defaultReps: 1, instructions: 'Stationary or outdoor cycling. Track by time or distance.' },
  { name: 'Jump Rope', muscleGroup: 'Cardio', equipment: 'Jump Rope', defaultSets: 3, defaultReps: 1, instructions: 'Jump rope for time. Great warm-up or HIIT cardio.' },
  { name: 'Burpees', muscleGroup: 'Cardio', equipment: 'Bodyweight', defaultSets: 3, defaultReps: 15, instructions: 'Squat down, jump feet back to plank, do push-up, jump feet forward, jump up.' },
]

async function main() {
  console.log('🌱 Seeding database with exercises...')
  
  for (const exercise of exercises) {
    await prisma.exercise.upsert({
      where: { id: exercise.name.toLowerCase().replace(/\s+/g, '-') },
      update: exercise,
      create: {
        id: exercise.name.toLowerCase().replace(/\s+/g, '-'),
        ...exercise,
        isCustom: false,
      },
    })
  }

  console.log(`✅ Seeded ${exercises.length} exercises`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
