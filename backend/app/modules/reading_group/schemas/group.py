from datetime import datetime, timezone as _tz
from typing import Optional
from pydantic import BaseModel, Field, field_validator
from app.modules.reading_group.models.group import MemberRole


def _utc(v):
    """naive datetime → UTC-aware로 변환 (MySQL이 tzinfo 없이 반환할 때 대비)."""
    if isinstance(v, datetime) and v.tzinfo is None:
        return v.replace(tzinfo=_tz.utc)
    return v


# ── Group ──────────────────────────────────────────────────────────────────

class GroupCreate(BaseModel):
    book_id: Optional[int] = None
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    max_member: int = Field(8, ge=2, le=20)
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None


class GroupUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    max_member: Optional[int] = Field(None, ge=2, le=20)
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None


class GroupResponse(BaseModel):
    id: int
    owner_id: int
    book_id: Optional[int]
    book_cover_url: Optional[str] = None
    book_page_count: Optional[int] = None
    name: str
    description: Optional[str]
    max_member: int
    invite_code: str
    start_date: Optional[datetime]
    end_date: Optional[datetime]
    created_at: datetime
    member_count: int = 0

    @field_validator('created_at', 'start_date', 'end_date', mode='before')
    @classmethod
    def ensure_utc(cls, v):
        return _utc(v)

    class Config:
        from_attributes = True


# ── Invite ─────────────────────────────────────────────────────────────────

class InviteCreate(BaseModel):
    expires_hours: int = Field(72, ge=1, le=720)


class InviteResponse(BaseModel):
    id: int
    group_id: int
    invite_code: str
    expires_at: datetime
    used: bool

    @field_validator('expires_at', mode='before')
    @classmethod
    def ensure_utc(cls, v):
        return _utc(v)

    class Config:
        from_attributes = True


class JoinGroupRequest(BaseModel):
    code: str = Field(..., description="상시 초대 코드 또는 임시 초대 코드")


# ── Member ─────────────────────────────────────────────────────────────────

class MemberResponse(BaseModel):
    id: int
    group_id: int
    user_id: int
    role: MemberRole
    joined_at: datetime
    nickname: Optional[str] = None
    profile_image: Optional[str] = None
    owner_notified: bool = True

    @field_validator('joined_at', mode='before')
    @classmethod
    def ensure_utc(cls, v):
        return _utc(v)

    class Config:
        from_attributes = True


class JoinGroupResponse(MemberResponse):
    book_added: bool = False
    book_title: Optional[str] = None


class DelegateRequest(BaseModel):
    target_user_id: int


# ── ChapterGoal ────────────────────────────────────────────────────────────

class ChapterGoalCreate(BaseModel):
    chapter_name: str = Field(..., max_length=100)
    target_date: datetime


class ChapterGoalUpdate(BaseModel):
    chapter_name: Optional[str] = Field(None, max_length=100)
    target_date: Optional[datetime] = None


class ChapterGoalResponse(BaseModel):
    id: int
    group_id: int
    chapter_name: str
    target_date: datetime

    class Config:
        from_attributes = True


# ── Progress ───────────────────────────────────────────────────────────────

class ProgressCreate(BaseModel):
    chapter: Optional[str] = Field(None, max_length=100)
    page: Optional[int] = Field(None, ge=0)
    progress: Optional[float] = Field(None, ge=0, le=100)
    bookmark_title: Optional[str] = Field(None, max_length=100)
    memo: Optional[str] = Field(None, max_length=300)

    @field_validator("progress")
    @classmethod
    def progress_or_page_required(cls, v, info):
        if v is None and info.data.get("page") is None:
            raise ValueError("page 또는 progress 중 하나는 필수입니다.")
        return v


class ProgressUpdate(BaseModel):
    chapter: Optional[str] = Field(None, max_length=100)
    page: Optional[int] = Field(None, ge=0)
    progress: Optional[float] = Field(None, ge=0, le=100)
    bookmark_title: Optional[str] = Field(None, max_length=100)
    memo: Optional[str] = Field(None, max_length=300)


class ProgressResponse(BaseModel):
    id: int
    group_id: int
    user_id: int
    chapter: Optional[str]
    page: Optional[int]
    progress: Optional[float]
    bookmark_title: Optional[str]
    memo: Optional[str]
    created_at: datetime
    nickname: Optional[str] = None
    deleted_by_owner: bool = False

    @field_validator('created_at', mode='before')
    @classmethod
    def ensure_utc(cls, v):
        if isinstance(v, datetime) and v.tzinfo is None:
            return v.replace(tzinfo=_tz.utc)
        return v

    class Config:
        from_attributes = True


# ── Comment ────────────────────────────────────────────────────────────────

class CommentCreate(BaseModel):
    progress_id: Optional[int] = None
    parent_comment_id: Optional[int] = None
    content: str = Field(..., min_length=1)
    quote: Optional[str] = None
    is_spoiler: bool = False


class CommentResponse(BaseModel):
    id: int
    group_id: int
    user_id: int
    progress_id: Optional[int]
    parent_comment_id: Optional[int]
    content: str
    quote: Optional[str]
    is_spoiler: bool
    created_at: datetime
    nickname: Optional[str] = None
    reactions: list = []
    deleted_by_owner: bool = False

    @field_validator('created_at', mode='before')
    @classmethod
    def ensure_utc(cls, v):
        return _utc(v)

    class Config:
        from_attributes = True


# ── Reaction ───────────────────────────────────────────────────────────────

class ReactionCreate(BaseModel):
    emoji: str = Field(..., max_length=20)


class ReactionResponse(BaseModel):
    id: int
    comment_id: int
    user_id: int
    emoji: str

    class Config:
        from_attributes = True
