from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime


# ── User ──────────────────────────────────────────────────────────────────────
class UserCreate(BaseModel):
    username:  str
    email:     str
    password:  str
    full_name: Optional[str] = ""

class UserOut(BaseModel):
    id:         int
    username:   str
    email:      str
    full_name:  Optional[str]
    is_admin:   bool
    created_at: datetime
    model_config = {"from_attributes": True}


# ── Token ─────────────────────────────────────────────────────────────────────
class Token(BaseModel):
    access_token: str
    token_type:   str
    is_admin:     bool
    username:     str


# ── Category ──────────────────────────────────────────────────────────────────
class CategoryCreate(BaseModel):
    name: str
    icon: Optional[str] = "📁"

class CategoryOut(BaseModel):
    id:   int
    name: str
    icon: str
    model_config = {"from_attributes": True}


# ── FAQ ───────────────────────────────────────────────────────────────────────
class FAQCreate(BaseModel):
    question:    str
    answer:      str
    category_id: Optional[int] = None
    is_approved: Optional[bool] = True

class FAQUpdate(BaseModel):
    question:    Optional[str]  = None
    answer:      Optional[str]  = None
    category_id: Optional[int]  = None
    is_approved: Optional[bool] = None

class FAQOut(BaseModel):
    id:          int
    question:    str
    answer:      str
    category_id: Optional[int]
    category:    Optional[CategoryOut]
    is_approved: bool
    view_count:  int
    created_at:  datetime
    updated_at:  datetime
    model_config = {"from_attributes": True}


# ── Question Request ───────────────────────────────────────────────────────────
class QuestionRequestCreate(BaseModel):
    question: str
    context:  Optional[str] = ""

class QuestionRequestOut(BaseModel):
    id:         int
    question:   str
    context:    Optional[str]
    status:     str
    created_at: datetime
    user_id:    int
    model_config = {"from_attributes": True}