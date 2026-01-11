from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File, Request, Response
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Literal
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt
import httpx
import shutil

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Config
JWT_SECRET = os.environ.get('JWT_SECRET', 'flexipose-secret-key-change-in-production')
JWT_ALGORITHM = 'HS256'
JWT_EXPIRATION_DAYS = 7

# Upload directory
UPLOAD_DIR = ROOT_DIR / 'uploads'
UPLOAD_DIR.mkdir(exist_ok=True)

app = FastAPI()
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ==================== MODELS ====================

class UserBase(BaseModel):
    model_config = ConfigDict(extra="ignore")
    email: EmailStr
    name: str
    role: Literal["teacher", "student", "admin"]

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str
    role: Literal["teacher", "student"]

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class User(UserBase):
    user_id: str
    picture: Optional[str] = None
    created_at: datetime

class TeacherProfile(BaseModel):
    model_config = ConfigDict(extra="ignore")
    user_id: str
    bio: Optional[str] = None
    years_experience: Optional[int] = None
    specialties: List[str] = []
    certifications: List[str] = []
    contact_info: Optional[str] = None

class StudentProfile(BaseModel):
    model_config = ConfigDict(extra="ignore")
    user_id: str
    experience_level: Literal["beginner", "intermediate", "advanced"] = "beginner"
    health_considerations: Optional[str] = None
    goals: Optional[str] = None

class ProfileUpdate(BaseModel):
    name: Optional[str] = None
    picture: Optional[str] = None
    bio: Optional[str] = None
    years_experience: Optional[int] = None
    specialties: Optional[List[str]] = None
    certifications: Optional[List[str]] = None
    contact_info: Optional[str] = None
    experience_level: Optional[Literal["beginner", "intermediate", "advanced"]] = None
    health_considerations: Optional[str] = None
    goals: Optional[str] = None

# Yoga Routine Models
class Pose(BaseModel):
    pose_id: str = Field(default_factory=lambda: f"pose_{uuid.uuid4().hex[:12]}")
    name: str
    image_url: Optional[str] = None
    instructions: str
    duration_seconds: int = 30
    repetitions: Optional[int] = None
    order: int

class YogaRoutineCreate(BaseModel):
    title: str
    description: Optional[str] = None
    difficulty: Literal["beginner", "intermediate", "advanced"] = "beginner"
    estimated_duration: int = 30
    poses: List[Pose] = []
    is_draft: bool = True

class YogaRoutine(BaseModel):
    model_config = ConfigDict(extra="ignore")
    routine_id: str
    teacher_id: str
    title: str
    description: Optional[str] = None
    difficulty: Literal["beginner", "intermediate", "advanced"]
    estimated_duration: int
    poses: List[Pose]
    is_draft: bool
    created_at: datetime
    updated_at: datetime

# Breathing Routine Models
class BreathingExercise(BaseModel):
    exercise_id: str = Field(default_factory=lambda: f"ex_{uuid.uuid4().hex[:12]}")
    name: str
    image_url: Optional[str] = None
    instructions: str
    inhale_seconds: int = 4
    hold_seconds: int = 4
    exhale_seconds: int = 4
    pause_seconds: int = 0
    cycles: int = 5
    order: int

class BreathingRoutineCreate(BaseModel):
    title: str
    description: Optional[str] = None
    total_duration: int = 10
    exercises: List[BreathingExercise] = []
    is_draft: bool = True

class BreathingRoutine(BaseModel):
    model_config = ConfigDict(extra="ignore")
    routine_id: str
    teacher_id: str
    title: str
    description: Optional[str] = None
    total_duration: int
    exercises: List[BreathingExercise]
    is_draft: bool
    created_at: datetime
    updated_at: datetime

# Assignment Models
class AssignmentCreate(BaseModel):
    routine_id: str
    routine_type: Literal["yoga", "breathing"]
    student_ids: List[str]
    notes: Optional[str] = None
    due_date: Optional[datetime] = None

class Assignment(BaseModel):
    model_config = ConfigDict(extra="ignore")
    assignment_id: str
    routine_id: str
    routine_type: Literal["yoga", "breathing"]
    teacher_id: str
    student_id: str
    notes: Optional[str] = None
    due_date: Optional[datetime] = None
    completed: bool = False
    completed_at: Optional[datetime] = None
    created_at: datetime

# Connection Models
class ConnectionInvite(BaseModel):
    student_email: str

class Connection(BaseModel):
    model_config = ConfigDict(extra="ignore")
    connection_id: str
    teacher_id: str
    student_id: str
    status: Literal["pending", "active", "removed"]
    created_at: datetime

# ==================== AUTH HELPERS ====================

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode(), hashed.encode())

def create_jwt_token(user_id: str) -> str:
    payload = {
        "user_id": user_id,
        "exp": datetime.now(timezone.utc) + timedelta(days=JWT_EXPIRATION_DAYS)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(request: Request) -> dict:
    # Check cookie first, then Authorization header
    token = request.cookies.get("session_token")
    if not token:
        auth_header = request.headers.get("Authorization")
        if auth_header and auth_header.startswith("Bearer "):
            token = auth_header.split(" ")[1]
    
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    # Check session in database
    session = await db.user_sessions.find_one({"session_token": token}, {"_id": 0})
    if not session:
        raise HTTPException(status_code=401, detail="Invalid session")
    
    # Check expiry
    expires_at = session.get("expires_at")
    if isinstance(expires_at, str):
        expires_at = datetime.fromisoformat(expires_at)
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=401, detail="Session expired")
    
    user = await db.users.find_one({"user_id": session["user_id"]}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    
    return user

async def require_role(user: dict, roles: List[str]):
    if user["role"] not in roles:
        raise HTTPException(status_code=403, detail="Permission denied")

# ==================== AUTH ENDPOINTS ====================

@api_router.post("/auth/register")
async def register(data: UserCreate, response: Response):
    existing = await db.users.find_one({"email": data.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = f"user_{uuid.uuid4().hex[:12]}"
    now = datetime.now(timezone.utc)
    
    user_doc = {
        "user_id": user_id,
        "email": data.email,
        "name": data.name,
        "role": data.role,
        "password_hash": hash_password(data.password),
        "picture": None,
        "created_at": now.isoformat()
    }
    await db.users.insert_one(user_doc.copy())
    
    # Create profile based on role
    if data.role == "teacher":
        profile_doc = {"user_id": user_id, "bio": None, "years_experience": None, "specialties": [], "certifications": [], "contact_info": None}
        await db.teacher_profiles.insert_one(profile_doc)
    else:
        profile_doc = {"user_id": user_id, "experience_level": "beginner", "health_considerations": None, "goals": None}
        await db.student_profiles.insert_one(profile_doc)
    
    # Create session
    session_token = f"session_{uuid.uuid4().hex}"
    session_doc = {
        "user_id": user_id,
        "session_token": session_token,
        "expires_at": (now + timedelta(days=JWT_EXPIRATION_DAYS)).isoformat(),
        "created_at": now.isoformat()
    }
    await db.user_sessions.insert_one(session_doc)
    
    response.set_cookie(
        key="session_token",
        value=session_token,
        httponly=True,
        secure=True,
        samesite="none",
        path="/",
        max_age=JWT_EXPIRATION_DAYS * 24 * 60 * 60
    )
    
    return {"user_id": user_id, "email": data.email, "name": data.name, "role": data.role, "picture": None}

@api_router.post("/auth/login")
async def login(data: UserLogin, response: Response):
    user = await db.users.find_one({"email": data.email}, {"_id": 0})
    if not user or not verify_password(data.password, user.get("password_hash", "")):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    now = datetime.now(timezone.utc)
    session_token = f"session_{uuid.uuid4().hex}"
    session_doc = {
        "user_id": user["user_id"],
        "session_token": session_token,
        "expires_at": (now + timedelta(days=JWT_EXPIRATION_DAYS)).isoformat(),
        "created_at": now.isoformat()
    }
    await db.user_sessions.insert_one(session_doc)
    
    response.set_cookie(
        key="session_token",
        value=session_token,
        httponly=True,
        secure=True,
        samesite="none",
        path="/",
        max_age=JWT_EXPIRATION_DAYS * 24 * 60 * 60
    )
    
    return {
        "user_id": user["user_id"],
        "email": user["email"],
        "name": user["name"],
        "role": user["role"],
        "picture": user.get("picture")
    }

@api_router.post("/auth/google-session")
async def google_session(request: Request, response: Response):
    body = await request.json()
    session_id = body.get("session_id")
    if not session_id:
        raise HTTPException(status_code=400, detail="session_id required")
    
    # Exchange session_id for user data
    async with httpx.AsyncClient() as client:
        res = await client.get(
            "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
            headers={"X-Session-ID": session_id}
        )
        if res.status_code != 200:
            raise HTTPException(status_code=401, detail="Invalid session_id")
        google_data = res.json()
    
    now = datetime.now(timezone.utc)
    
    # Check if user exists
    existing = await db.users.find_one({"email": google_data["email"]}, {"_id": 0})
    if existing:
        user_id = existing["user_id"]
        # Update user data
        await db.users.update_one(
            {"user_id": user_id},
            {"$set": {"name": google_data["name"], "picture": google_data.get("picture")}}
        )
        role = existing["role"]
    else:
        # Create new user - default to student, can be changed later
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        role = "student"
        user_doc = {
            "user_id": user_id,
            "email": google_data["email"],
            "name": google_data["name"],
            "role": role,
            "picture": google_data.get("picture"),
            "password_hash": None,
            "created_at": now.isoformat()
        }
        await db.users.insert_one(user_doc)
        
        # Create student profile by default
        profile_doc = {"user_id": user_id, "experience_level": "beginner", "health_considerations": None, "goals": None}
        await db.student_profiles.insert_one(profile_doc)
    
    # Store session
    session_token = google_data.get("session_token", f"session_{uuid.uuid4().hex}")
    session_doc = {
        "user_id": user_id,
        "session_token": session_token,
        "expires_at": (now + timedelta(days=JWT_EXPIRATION_DAYS)).isoformat(),
        "created_at": now.isoformat()
    }
    await db.user_sessions.insert_one(session_doc)
    
    response.set_cookie(
        key="session_token",
        value=session_token,
        httponly=True,
        secure=True,
        samesite="none",
        path="/",
        max_age=JWT_EXPIRATION_DAYS * 24 * 60 * 60
    )
    
    return {
        "user_id": user_id,
        "email": google_data["email"],
        "name": google_data["name"],
        "role": role,
        "picture": google_data.get("picture")
    }

@api_router.get("/auth/me")
async def get_me(request: Request):
    user = await get_current_user(request)
    return {
        "user_id": user["user_id"],
        "email": user["email"],
        "name": user["name"],
        "role": user["role"],
        "picture": user.get("picture")
    }

@api_router.post("/auth/logout")
async def logout(request: Request, response: Response):
    token = request.cookies.get("session_token")
    if token:
        await db.user_sessions.delete_one({"session_token": token})
    response.delete_cookie("session_token", path="/")
    return {"message": "Logged out"}

@api_router.post("/auth/update-role")
async def update_role(request: Request):
    user = await get_current_user(request)
    body = await request.json()
    new_role = body.get("role")
    if new_role not in ["teacher", "student"]:
        raise HTTPException(status_code=400, detail="Invalid role")
    
    old_role = user["role"]
    if old_role == new_role:
        return {"message": "Role unchanged"}
    
    await db.users.update_one({"user_id": user["user_id"]}, {"$set": {"role": new_role}})
    
    # Create appropriate profile if switching roles
    if new_role == "teacher":
        existing = await db.teacher_profiles.find_one({"user_id": user["user_id"]})
        if not existing:
            await db.teacher_profiles.insert_one({"user_id": user["user_id"], "bio": None, "years_experience": None, "specialties": [], "certifications": [], "contact_info": None})
    else:
        existing = await db.student_profiles.find_one({"user_id": user["user_id"]})
        if not existing:
            await db.student_profiles.insert_one({"user_id": user["user_id"], "experience_level": "beginner", "health_considerations": None, "goals": None})
    
    return {"message": "Role updated", "role": new_role}

# ==================== PROFILE ENDPOINTS ====================

@api_router.get("/profile")
async def get_profile(request: Request):
    user = await get_current_user(request)
    
    if user["role"] == "teacher":
        profile = await db.teacher_profiles.find_one({"user_id": user["user_id"]}, {"_id": 0})
    else:
        profile = await db.student_profiles.find_one({"user_id": user["user_id"]}, {"_id": 0})
    
    return {**user, "profile": profile or {}}

@api_router.put("/profile")
async def update_profile(data: ProfileUpdate, request: Request):
    user = await get_current_user(request)
    
    user_updates = {}
    if data.name:
        user_updates["name"] = data.name
    if data.picture:
        user_updates["picture"] = data.picture
    
    if user_updates:
        await db.users.update_one({"user_id": user["user_id"]}, {"$set": user_updates})
    
    if user["role"] == "teacher":
        profile_updates = {}
        if data.bio is not None:
            profile_updates["bio"] = data.bio
        if data.years_experience is not None:
            profile_updates["years_experience"] = data.years_experience
        if data.specialties is not None:
            profile_updates["specialties"] = data.specialties
        if data.certifications is not None:
            profile_updates["certifications"] = data.certifications
        if data.contact_info is not None:
            profile_updates["contact_info"] = data.contact_info
        if profile_updates:
            await db.teacher_profiles.update_one({"user_id": user["user_id"]}, {"$set": profile_updates})
    else:
        profile_updates = {}
        if data.experience_level is not None:
            profile_updates["experience_level"] = data.experience_level
        if data.health_considerations is not None:
            profile_updates["health_considerations"] = data.health_considerations
        if data.goals is not None:
            profile_updates["goals"] = data.goals
        if profile_updates:
            await db.student_profiles.update_one({"user_id": user["user_id"]}, {"$set": profile_updates})
    
    return {"message": "Profile updated"}

# ==================== YOGA ROUTINE ENDPOINTS ====================

@api_router.post("/routines/yoga")
async def create_yoga_routine(data: YogaRoutineCreate, request: Request):
    user = await get_current_user(request)
    await require_role(user, ["teacher", "admin"])
    
    now = datetime.now(timezone.utc)
    routine_id = f"yoga_{uuid.uuid4().hex[:12]}"
    
    routine_doc = {
        "routine_id": routine_id,
        "teacher_id": user["user_id"],
        "title": data.title,
        "description": data.description,
        "difficulty": data.difficulty,
        "estimated_duration": data.estimated_duration,
        "poses": [p.model_dump() for p in data.poses],
        "is_draft": data.is_draft,
        "created_at": now.isoformat(),
        "updated_at": now.isoformat()
    }
    await db.yoga_routines.insert_one(routine_doc)
    
    # Return without MongoDB _id field
    response_doc = {k: v for k, v in routine_doc.items() if k != '_id'}
    response_doc["created_at"] = now
    response_doc["updated_at"] = now
    return response_doc

@api_router.get("/routines/yoga")
async def list_yoga_routines(request: Request):
    user = await get_current_user(request)
    
    if user["role"] == "teacher":
        routines = await db.yoga_routines.find({"teacher_id": user["user_id"]}, {"_id": 0}).to_list(1000)
    elif user["role"] == "admin":
        routines = await db.yoga_routines.find({}, {"_id": 0}).to_list(1000)
    else:
        # Students see routines assigned to them
        assignments = await db.assignments.find({"student_id": user["user_id"], "routine_type": "yoga"}, {"_id": 0}).to_list(1000)
        routine_ids = [a["routine_id"] for a in assignments]
        routines = await db.yoga_routines.find({"routine_id": {"$in": routine_ids}}, {"_id": 0}).to_list(1000)
    
    return routines

@api_router.get("/routines/yoga/{routine_id}")
async def get_yoga_routine(routine_id: str, request: Request):
    user = await get_current_user(request)
    routine = await db.yoga_routines.find_one({"routine_id": routine_id}, {"_id": 0})
    if not routine:
        raise HTTPException(status_code=404, detail="Routine not found")
    return routine

@api_router.put("/routines/yoga/{routine_id}")
async def update_yoga_routine(routine_id: str, data: YogaRoutineCreate, request: Request):
    user = await get_current_user(request)
    await require_role(user, ["teacher", "admin"])
    
    routine = await db.yoga_routines.find_one({"routine_id": routine_id}, {"_id": 0})
    if not routine:
        raise HTTPException(status_code=404, detail="Routine not found")
    if routine["teacher_id"] != user["user_id"] and user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    
    now = datetime.now(timezone.utc)
    update_doc = {
        "title": data.title,
        "description": data.description,
        "difficulty": data.difficulty,
        "estimated_duration": data.estimated_duration,
        "poses": [p.model_dump() for p in data.poses],
        "is_draft": data.is_draft,
        "updated_at": now.isoformat()
    }
    await db.yoga_routines.update_one({"routine_id": routine_id}, {"$set": update_doc})
    
    return {"message": "Routine updated"}

@api_router.delete("/routines/yoga/{routine_id}")
async def delete_yoga_routine(routine_id: str, request: Request):
    user = await get_current_user(request)
    await require_role(user, ["teacher", "admin"])
    
    routine = await db.yoga_routines.find_one({"routine_id": routine_id}, {"_id": 0})
    if not routine:
        raise HTTPException(status_code=404, detail="Routine not found")
    if routine["teacher_id"] != user["user_id"] and user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    
    await db.yoga_routines.delete_one({"routine_id": routine_id})
    await db.assignments.delete_many({"routine_id": routine_id})
    
    return {"message": "Routine deleted"}

# ==================== BREATHING ROUTINE ENDPOINTS ====================

@api_router.post("/routines/breathing")
async def create_breathing_routine(data: BreathingRoutineCreate, request: Request):
    user = await get_current_user(request)
    await require_role(user, ["teacher", "admin"])
    
    now = datetime.now(timezone.utc)
    routine_id = f"breath_{uuid.uuid4().hex[:12]}"
    
    routine_doc = {
        "routine_id": routine_id,
        "teacher_id": user["user_id"],
        "title": data.title,
        "description": data.description,
        "total_duration": data.total_duration,
        "exercises": [e.model_dump() for e in data.exercises],
        "is_draft": data.is_draft,
        "created_at": now.isoformat(),
        "updated_at": now.isoformat()
    }
    await db.breathing_routines.insert_one(routine_doc)
    
    # Return without MongoDB _id field
    response_doc = {k: v for k, v in routine_doc.items() if k != '_id'}
    response_doc["created_at"] = now
    response_doc["updated_at"] = now
    return response_doc

@api_router.get("/routines/breathing")
async def list_breathing_routines(request: Request):
    user = await get_current_user(request)
    
    if user["role"] == "teacher":
        routines = await db.breathing_routines.find({"teacher_id": user["user_id"]}, {"_id": 0}).to_list(1000)
    elif user["role"] == "admin":
        routines = await db.breathing_routines.find({}, {"_id": 0}).to_list(1000)
    else:
        assignments = await db.assignments.find({"student_id": user["user_id"], "routine_type": "breathing"}, {"_id": 0}).to_list(1000)
        routine_ids = [a["routine_id"] for a in assignments]
        routines = await db.breathing_routines.find({"routine_id": {"$in": routine_ids}}, {"_id": 0}).to_list(1000)
    
    return routines

@api_router.get("/routines/breathing/{routine_id}")
async def get_breathing_routine(routine_id: str, request: Request):
    user = await get_current_user(request)
    routine = await db.breathing_routines.find_one({"routine_id": routine_id}, {"_id": 0})
    if not routine:
        raise HTTPException(status_code=404, detail="Routine not found")
    return routine

@api_router.put("/routines/breathing/{routine_id}")
async def update_breathing_routine(routine_id: str, data: BreathingRoutineCreate, request: Request):
    user = await get_current_user(request)
    await require_role(user, ["teacher", "admin"])
    
    routine = await db.breathing_routines.find_one({"routine_id": routine_id}, {"_id": 0})
    if not routine:
        raise HTTPException(status_code=404, detail="Routine not found")
    if routine["teacher_id"] != user["user_id"] and user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    
    now = datetime.now(timezone.utc)
    update_doc = {
        "title": data.title,
        "description": data.description,
        "total_duration": data.total_duration,
        "exercises": [e.model_dump() for e in data.exercises],
        "is_draft": data.is_draft,
        "updated_at": now.isoformat()
    }
    await db.breathing_routines.update_one({"routine_id": routine_id}, {"$set": update_doc})
    
    return {"message": "Routine updated"}

@api_router.delete("/routines/breathing/{routine_id}")
async def delete_breathing_routine(routine_id: str, request: Request):
    user = await get_current_user(request)
    await require_role(user, ["teacher", "admin"])
    
    routine = await db.breathing_routines.find_one({"routine_id": routine_id}, {"_id": 0})
    if not routine:
        raise HTTPException(status_code=404, detail="Routine not found")
    if routine["teacher_id"] != user["user_id"] and user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    
    await db.breathing_routines.delete_one({"routine_id": routine_id})
    await db.assignments.delete_many({"routine_id": routine_id})
    
    return {"message": "Routine deleted"}

# ==================== ASSIGNMENT ENDPOINTS ====================

@api_router.post("/assignments")
async def create_assignment(data: AssignmentCreate, request: Request):
    user = await get_current_user(request)
    await require_role(user, ["teacher", "admin"])
    
    now = datetime.now(timezone.utc)
    assignments = []
    
    for student_id in data.student_ids:
        # Check connection exists
        connection = await db.connections.find_one({
            "teacher_id": user["user_id"],
            "student_id": student_id,
            "status": "active"
        }, {"_id": 0})
        if not connection and user["role"] != "admin":
            continue
        
        assignment_id = f"assign_{uuid.uuid4().hex[:12]}"
        assignment_doc = {
            "assignment_id": assignment_id,
            "routine_id": data.routine_id,
            "routine_type": data.routine_type,
            "teacher_id": user["user_id"],
            "student_id": student_id,
            "notes": data.notes,
            "due_date": data.due_date.isoformat() if data.due_date else None,
            "completed": False,
            "completed_at": None,
            "created_at": now.isoformat()
        }
        await db.assignments.insert_one(assignment_doc.copy())
        # Return clean version without potential _id
        assignments.append({
            "assignment_id": assignment_id,
            "routine_id": data.routine_id,
            "routine_type": data.routine_type,
            "student_id": student_id,
            "created_at": now.isoformat()
        })
    
    return {"message": f"Created {len(assignments)} assignments", "assignments": assignments}

@api_router.get("/assignments")
async def list_assignments(request: Request):
    user = await get_current_user(request)
    
    if user["role"] == "teacher":
        assignments = await db.assignments.find({"teacher_id": user["user_id"]}, {"_id": 0}).to_list(1000)
    elif user["role"] == "admin":
        assignments = await db.assignments.find({}, {"_id": 0}).to_list(1000)
    else:
        assignments = await db.assignments.find({"student_id": user["user_id"]}, {"_id": 0}).to_list(1000)
    
    # Enrich with routine and user info
    for assignment in assignments:
        if assignment["routine_type"] == "yoga":
            routine = await db.yoga_routines.find_one({"routine_id": assignment["routine_id"]}, {"_id": 0})
        else:
            routine = await db.breathing_routines.find_one({"routine_id": assignment["routine_id"]}, {"_id": 0})
        assignment["routine"] = routine
        
        teacher = await db.users.find_one({"user_id": assignment["teacher_id"]}, {"_id": 0, "password_hash": 0})
        assignment["teacher"] = teacher
        
        student = await db.users.find_one({"user_id": assignment["student_id"]}, {"_id": 0, "password_hash": 0})
        assignment["student"] = student
    
    return assignments

@api_router.post("/assignments/{assignment_id}/complete")
async def complete_assignment(assignment_id: str, request: Request):
    user = await get_current_user(request)
    
    assignment = await db.assignments.find_one({"assignment_id": assignment_id}, {"_id": 0})
    if not assignment:
        raise HTTPException(status_code=404, detail="Assignment not found")
    if assignment["student_id"] != user["user_id"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    now = datetime.now(timezone.utc)
    await db.assignments.update_one(
        {"assignment_id": assignment_id},
        {"$set": {"completed": True, "completed_at": now.isoformat()}}
    )
    
    # Add completion history
    history_doc = {
        "history_id": f"hist_{uuid.uuid4().hex[:12]}",
        "assignment_id": assignment_id,
        "student_id": user["user_id"],
        "completed_at": now.isoformat()
    }
    await db.completion_history.insert_one(history_doc)
    
    return {"message": "Assignment marked complete"}

# ==================== CONNECTION ENDPOINTS ====================

@api_router.post("/connections/invite")
async def invite_student(data: ConnectionInvite, request: Request):
    user = await get_current_user(request)
    await require_role(user, ["teacher"])
    
    student = await db.users.find_one({"email": data.student_email, "role": "student"}, {"_id": 0})
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Check if connection already exists
    existing = await db.connections.find_one({
        "teacher_id": user["user_id"],
        "student_id": student["user_id"],
        "status": {"$in": ["pending", "active"]}
    }, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Connection already exists")
    
    now = datetime.now(timezone.utc)
    connection_id = f"conn_{uuid.uuid4().hex[:12]}"
    connection_doc = {
        "connection_id": connection_id,
        "teacher_id": user["user_id"],
        "student_id": student["user_id"],
        "status": "pending",
        "created_at": now.isoformat()
    }
    await db.connections.insert_one(connection_doc)
    
    return {"message": "Invitation sent", "connection_id": connection_id}

@api_router.get("/connections")
async def list_connections(request: Request):
    user = await get_current_user(request)
    
    if user["role"] == "teacher":
        connections = await db.connections.find({"teacher_id": user["user_id"], "status": {"$in": ["pending", "active"]}}, {"_id": 0}).to_list(1000)
        # Enrich with student info
        for conn in connections:
            student = await db.users.find_one({"user_id": conn["student_id"]}, {"_id": 0, "password_hash": 0})
            conn["student"] = student
    else:
        connections = await db.connections.find({"student_id": user["user_id"], "status": {"$in": ["pending", "active"]}}, {"_id": 0}).to_list(1000)
        # Enrich with teacher info
        for conn in connections:
            teacher = await db.users.find_one({"user_id": conn["teacher_id"]}, {"_id": 0, "password_hash": 0})
            conn["teacher"] = teacher
    
    return connections

@api_router.get("/connections/pending")
async def get_pending_invitations(request: Request):
    user = await get_current_user(request)
    
    if user["role"] == "student":
        connections = await db.connections.find({"student_id": user["user_id"], "status": "pending"}, {"_id": 0}).to_list(1000)
        for conn in connections:
            teacher = await db.users.find_one({"user_id": conn["teacher_id"]}, {"_id": 0, "password_hash": 0})
            conn["teacher"] = teacher
    else:
        connections = await db.connections.find({"teacher_id": user["user_id"], "status": "pending"}, {"_id": 0}).to_list(1000)
        for conn in connections:
            student = await db.users.find_one({"user_id": conn["student_id"]}, {"_id": 0, "password_hash": 0})
            conn["student"] = student
    
    return connections

@api_router.post("/connections/{connection_id}/accept")
async def accept_connection(connection_id: str, request: Request):
    user = await get_current_user(request)
    
    connection = await db.connections.find_one({"connection_id": connection_id, "student_id": user["user_id"]}, {"_id": 0})
    if not connection:
        raise HTTPException(status_code=404, detail="Connection not found")
    if connection["status"] != "pending":
        raise HTTPException(status_code=400, detail="Connection already processed")
    
    # Check if student already has an active teacher (one teacher limit)
    active_connection = await db.connections.find_one({
        "student_id": user["user_id"],
        "status": "active"
    }, {"_id": 0})
    if active_connection:
        raise HTTPException(status_code=400, detail="You already have an active teacher. Disconnect first to accept a new one.")
    
    await db.connections.update_one({"connection_id": connection_id}, {"$set": {"status": "active"}})
    
    return {"message": "Connection accepted"}

@api_router.post("/connections/{connection_id}/reject")
async def reject_connection(connection_id: str, request: Request):
    user = await get_current_user(request)
    
    connection = await db.connections.find_one({"connection_id": connection_id, "student_id": user["user_id"]}, {"_id": 0})
    if not connection:
        raise HTTPException(status_code=404, detail="Connection not found")
    
    await db.connections.update_one({"connection_id": connection_id}, {"$set": {"status": "removed"}})
    
    return {"message": "Connection rejected"}

@api_router.delete("/connections/{connection_id}")
async def remove_connection(connection_id: str, request: Request):
    user = await get_current_user(request)
    
    connection = await db.connections.find_one({"connection_id": connection_id}, {"_id": 0})
    if not connection:
        raise HTTPException(status_code=404, detail="Connection not found")
    if connection["teacher_id"] != user["user_id"] and connection["student_id"] != user["user_id"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    await db.connections.update_one({"connection_id": connection_id}, {"$set": {"status": "removed"}})
    
    return {"message": "Connection removed"}

# ==================== STUDENTS ENDPOINTS (for teachers) ====================

@api_router.get("/students")
async def list_students(request: Request):
    user = await get_current_user(request)
    await require_role(user, ["teacher", "admin"])
    
    if user["role"] == "admin":
        students = await db.users.find({"role": "student"}, {"_id": 0, "password_hash": 0}).to_list(1000)
    else:
        connections = await db.connections.find({"teacher_id": user["user_id"], "status": "active"}, {"_id": 0}).to_list(1000)
        student_ids = [c["student_id"] for c in connections]
        students = await db.users.find({"user_id": {"$in": student_ids}}, {"_id": 0, "password_hash": 0}).to_list(1000)
    
    # Enrich with profiles and progress
    for student in students:
        profile = await db.student_profiles.find_one({"user_id": student["user_id"]}, {"_id": 0})
        student["profile"] = profile
        
        # Get completion stats
        total = await db.assignments.count_documents({"student_id": student["user_id"]})
        completed = await db.assignments.count_documents({"student_id": student["user_id"], "completed": True})
        student["stats"] = {"total_assignments": total, "completed_assignments": completed}
    
    return students

@api_router.get("/students/{student_id}/progress")
async def get_student_progress(student_id: str, request: Request):
    user = await get_current_user(request)
    await require_role(user, ["teacher", "admin"])
    
    # Verify teacher has connection to student
    if user["role"] == "teacher":
        connection = await db.connections.find_one({
            "teacher_id": user["user_id"],
            "student_id": student_id,
            "status": "active"
        }, {"_id": 0})
        if not connection:
            raise HTTPException(status_code=403, detail="Not connected to this student")
    
    assignments = await db.assignments.find({"student_id": student_id}, {"_id": 0}).to_list(1000)
    
    for assignment in assignments:
        if assignment["routine_type"] == "yoga":
            routine = await db.yoga_routines.find_one({"routine_id": assignment["routine_id"]}, {"_id": 0})
        else:
            routine = await db.breathing_routines.find_one({"routine_id": assignment["routine_id"]}, {"_id": 0})
        assignment["routine"] = routine
    
    history = await db.completion_history.find({"student_id": student_id}, {"_id": 0}).sort("completed_at", -1).to_list(100)
    
    return {"assignments": assignments, "history": history}

# ==================== ADMIN ENDPOINTS ====================

@api_router.get("/admin/users")
async def admin_list_users(request: Request):
    user = await get_current_user(request)
    await require_role(user, ["admin"])
    
    users = await db.users.find({}, {"_id": 0, "password_hash": 0}).to_list(1000)
    return users

@api_router.get("/admin/analytics")
async def admin_analytics(request: Request):
    user = await get_current_user(request)
    await require_role(user, ["admin"])
    
    total_users = await db.users.count_documents({})
    teachers = await db.users.count_documents({"role": "teacher"})
    students = await db.users.count_documents({"role": "student"})
    yoga_routines = await db.yoga_routines.count_documents({})
    breathing_routines = await db.breathing_routines.count_documents({})
    total_assignments = await db.assignments.count_documents({})
    completed_assignments = await db.assignments.count_documents({"completed": True})
    active_connections = await db.connections.count_documents({"status": "active"})
    
    return {
        "total_users": total_users,
        "teachers": teachers,
        "students": students,
        "yoga_routines": yoga_routines,
        "breathing_routines": breathing_routines,
        "total_assignments": total_assignments,
        "completed_assignments": completed_assignments,
        "active_connections": active_connections,
        "completion_rate": round(completed_assignments / total_assignments * 100, 1) if total_assignments > 0 else 0
    }

@api_router.post("/admin/users/{user_id}/suspend")
async def admin_suspend_user(user_id: str, request: Request):
    user = await get_current_user(request)
    await require_role(user, ["admin"])
    
    await db.users.update_one({"user_id": user_id}, {"$set": {"suspended": True}})
    return {"message": "User suspended"}

@api_router.post("/admin/users/{user_id}/restore")
async def admin_restore_user(user_id: str, request: Request):
    user = await get_current_user(request)
    await require_role(user, ["admin"])
    
    await db.users.update_one({"user_id": user_id}, {"$set": {"suspended": False}})
    return {"message": "User restored"}

@api_router.delete("/admin/users/{user_id}")
async def admin_delete_user(user_id: str, request: Request):
    user = await get_current_user(request)
    await require_role(user, ["admin"])
    
    await db.users.delete_one({"user_id": user_id})
    await db.teacher_profiles.delete_one({"user_id": user_id})
    await db.student_profiles.delete_one({"user_id": user_id})
    await db.user_sessions.delete_many({"user_id": user_id})
    await db.connections.delete_many({"$or": [{"teacher_id": user_id}, {"student_id": user_id}]})
    await db.assignments.delete_many({"$or": [{"teacher_id": user_id}, {"student_id": user_id}]})
    
    return {"message": "User deleted"}

# ==================== FILE UPLOAD ====================

@api_router.post("/upload")
async def upload_file(file: UploadFile = File(...), request: Request = None):
    if request:
        await get_current_user(request)
    
    allowed_types = ["image/jpeg", "image/png", "image/webp"]
    if file.content_type not in allowed_types:
        raise HTTPException(status_code=400, detail="Only JPEG, PNG, and WebP images allowed")
    
    file_id = f"img_{uuid.uuid4().hex[:12]}"
    ext = file.filename.split(".")[-1] if "." in file.filename else "jpg"
    filename = f"{file_id}.{ext}"
    filepath = UPLOAD_DIR / filename
    
    with open(filepath, "wb") as f:
        shutil.copyfileobj(file.file, f)
    
    backend_url = os.environ.get("BACKEND_URL", "")
    return {"url": f"{backend_url}/api/uploads/{filename}", "filename": filename}

@api_router.get("/uploads/{filename}")
async def get_upload(filename: str):
    filepath = UPLOAD_DIR / filename
    if not filepath.exists():
        raise HTTPException(status_code=404, detail="File not found")
    
    from fastapi.responses import FileResponse
    return FileResponse(filepath)

# ==================== APP SETUP ====================

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
