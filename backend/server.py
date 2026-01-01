from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime
from bson import ObjectId
from emergentintegrations.llm.chat import LlmChat, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# ============= Models =============

class PyObjectId(str):
    @classmethod
    def __get_validators__(cls):
        yield cls.validate

    @classmethod
    def validate(cls, v):
        if not ObjectId.is_valid(v):
            raise ValueError("Invalid ObjectId")
        return str(v)

class UserProfile(BaseModel):
    user_id: str = Field(default_factory=lambda: str(ObjectId()))
    name: str
    age: Optional[int] = None
    height: Optional[float] = None  # in cm
    current_weight: Optional[float] = None  # in kg
    goal_weight: Optional[float] = None
    fitness_goal: str = "general"  # general, weight_loss, muscle_gain, endurance
    activity_level: str = "moderate"  # sedentary, light, moderate, active, very_active
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

class Exercise(BaseModel):
    name: str
    sets: int
    reps: int
    weight: Optional[float] = None  # in kg
    duration: Optional[int] = None  # in seconds
    notes: Optional[str] = None

class Workout(BaseModel):
    id: str = Field(default_factory=lambda: str(ObjectId()))
    user_id: str
    workout_type: str  # strength, cardio, flexibility, sports
    exercises: List[Exercise]
    duration: int  # in minutes
    calories_burned: Optional[int] = None
    notes: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)

class ProgressEntry(BaseModel):
    id: str = Field(default_factory=lambda: str(ObjectId()))
    user_id: str
    weight: Optional[float] = None
    photo: Optional[str] = None  # base64 encoded
    chest: Optional[float] = None  # in cm
    waist: Optional[float] = None
    hips: Optional[float] = None
    arms: Optional[float] = None
    thighs: Optional[float] = None
    notes: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)

class AIRecommendationRequest(BaseModel):
    user_id: str
    fitness_goal: str
    activity_level: str
    current_workout_history: Optional[str] = None

class DailyStats(BaseModel):
    steps: int = 0
    calories: int = 0
    workouts_completed: int = 0
    active_minutes: int = 0

# ============= Routes =============

@api_router.get("/")
async def root():
    return {"message": "FitGenius API"}

# User Profile Routes
@api_router.post("/profile", response_model=UserProfile)
async def create_or_update_profile(profile: UserProfile):
    try:
        profile.updated_at = datetime.utcnow()
        profile_dict = profile.dict()
        
        # Check if profile exists
        existing = await db.profiles.find_one({"user_id": profile.user_id})
        if existing:
            await db.profiles.update_one(
                {"user_id": profile.user_id},
                {"$set": profile_dict}
            )
        else:
            await db.profiles.insert_one(profile_dict)
        
        return profile
    except Exception as e:
        logger.error(f"Error creating/updating profile: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/profile/{user_id}", response_model=UserProfile)
async def get_profile(user_id: str):
    try:
        profile = await db.profiles.find_one({"user_id": user_id})
        if not profile:
            raise HTTPException(status_code=404, detail="Profile not found")
        return UserProfile(**profile)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching profile: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# Workout Routes
@api_router.post("/workouts", response_model=Workout)
async def create_workout(workout: Workout):
    try:
        workout_dict = workout.dict()
        await db.workouts.insert_one(workout_dict)
        return workout
    except Exception as e:
        logger.error(f"Error creating workout: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/workouts/{user_id}", response_model=List[Workout])
async def get_workouts(user_id: str, limit: int = 50):
    try:
        workouts = await db.workouts.find(
            {"user_id": user_id}
        ).sort("created_at", -1).limit(limit).to_list(limit)
        return [Workout(**w) for w in workouts]
    except Exception as e:
        logger.error(f"Error fetching workouts: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.delete("/workouts/{workout_id}")
async def delete_workout(workout_id: str):
    try:
        result = await db.workouts.delete_one({"id": workout_id})
        if result.deleted_count == 0:
            raise HTTPException(status_code=404, detail="Workout not found")
        return {"message": "Workout deleted successfully"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting workout: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# Progress Routes
@api_router.post("/progress", response_model=ProgressEntry)
async def create_progress_entry(entry: ProgressEntry):
    try:
        entry_dict = entry.dict()
        await db.progress.insert_one(entry_dict)
        return entry
    except Exception as e:
        logger.error(f"Error creating progress entry: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/progress/{user_id}", response_model=List[ProgressEntry])
async def get_progress(user_id: str, limit: int = 50):
    try:
        entries = await db.progress.find(
            {"user_id": user_id}
        ).sort("created_at", -1).limit(limit).to_list(limit)
        return [ProgressEntry(**e) for e in entries]
    except Exception as e:
        logger.error(f"Error fetching progress: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# Statistics Routes
@api_router.get("/stats/{user_id}")
async def get_user_stats(user_id: str):
    try:
        # Get workout count and total stats
        workouts = await db.workouts.find({"user_id": user_id}).to_list(1000)
        
        total_workouts = len(workouts)
        total_duration = sum(w.get("duration", 0) for w in workouts)
        total_calories = sum(w.get("calories_burned", 0) for w in workouts if w.get("calories_burned"))
        
        # Get progress entries
        progress_entries = await db.progress.find({"user_id": user_id}).to_list(1000)
        
        # Calculate weight change
        weight_entries = [p for p in progress_entries if p.get("weight")]
        weight_change = 0
        if len(weight_entries) >= 2:
            sorted_weights = sorted(weight_entries, key=lambda x: x["created_at"])
            weight_change = sorted_weights[-1]["weight"] - sorted_weights[0]["weight"]
        
        return {
            "total_workouts": total_workouts,
            "total_duration_minutes": total_duration,
            "total_calories_burned": total_calories,
            "progress_photos": len([p for p in progress_entries if p.get("photo")]),
            "weight_change": round(weight_change, 1),
            "recent_workouts": len([w for w in workouts if (datetime.utcnow() - w["created_at"]).days <= 7])
        }
    except Exception as e:
        logger.error(f"Error fetching stats: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# AI Recommendations
@api_router.post("/ai/recommendations")
async def get_ai_recommendations(request: AIRecommendationRequest):
    try:
        emergent_key = os.getenv("EMERGENT_LLM_KEY")
        if not emergent_key:
            raise HTTPException(status_code=500, detail="AI service not configured")
        
        # Create personalized prompt
        prompt = f"""You are a professional fitness coach. Create a personalized workout plan.

User Profile:
- Fitness Goal: {request.fitness_goal}
- Activity Level: {request.activity_level}
{f'- Recent Activity: {request.current_workout_history}' if request.current_workout_history else ''}

Provide:
1. A recommended weekly workout plan (3-5 days)
2. Specific exercises with sets/reps
3. Nutrition tips
4. Recovery advice

Be encouraging and specific. Format as a structured plan."""
        
        # Initialize AI chat
        chat = LlmChat(
            api_key=emergent_key,
            session_id=f"fitness_{request.user_id}",
            system_message="You are an expert fitness coach providing personalized workout recommendations."
        ).with_model("openai", "gpt-5.2")
        
        user_message = UserMessage(text=prompt)
        response = await chat.send_message(user_message)
        
        return {"recommendation": response}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error generating AI recommendations: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# Exercise Library
@api_router.get("/exercises")
async def get_exercise_library():
    exercises = [
        {"name": "Bench Press", "category": "Chest", "equipment": "Barbell", "difficulty": "Intermediate"},
        {"name": "Squats", "category": "Legs", "equipment": "Barbell", "difficulty": "Intermediate"},
        {"name": "Deadlifts", "category": "Back", "equipment": "Barbell", "difficulty": "Advanced"},
        {"name": "Push-ups", "category": "Chest", "equipment": "Bodyweight", "difficulty": "Beginner"},
        {"name": "Pull-ups", "category": "Back", "equipment": "Bodyweight", "difficulty": "Intermediate"},
        {"name": "Dumbbell Curls", "category": "Arms", "equipment": "Dumbbell", "difficulty": "Beginner"},
        {"name": "Shoulder Press", "category": "Shoulders", "equipment": "Dumbbell", "difficulty": "Intermediate"},
        {"name": "Lunges", "category": "Legs", "equipment": "Bodyweight", "difficulty": "Beginner"},
        {"name": "Plank", "category": "Core", "equipment": "Bodyweight", "difficulty": "Beginner"},
        {"name": "Running", "category": "Cardio", "equipment": "None", "difficulty": "Beginner"},
        {"name": "Cycling", "category": "Cardio", "equipment": "Bike", "difficulty": "Beginner"},
        {"name": "Burpees", "category": "Full Body", "equipment": "Bodyweight", "difficulty": "Intermediate"},
    ]
    return {"exercises": exercises}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
