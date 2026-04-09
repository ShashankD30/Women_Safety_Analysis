from sqlalchemy import Column, Integer, String, DateTime
from database import Base
import datetime

class Post(Base):
    __tablename__ = "posts"

    id = Column(Integer, primary_key=True, index=True)
    content = Column(String)
    location = Column(String, index=True, nullable=True) # Extracted location
    safe_status = Column(String) # "Safe", "Neutral", "Unsafe"
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)
    platform = Column(String) # source platform
