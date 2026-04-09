from pydantic import BaseModel, ConfigDict
from typing import Optional
from datetime import datetime

class PostBase(BaseModel):
    content: str
    platform: Optional[str] = "Manual Analysis"

class PostCreate(PostBase):
    pass

class PostResponse(PostBase):
    id: int
    location: Optional[str]
    safe_status: str
    timestamp: datetime

    model_config = ConfigDict(from_attributes=True)
