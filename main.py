from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List

import models
import schemas
from database import engine, get_db
import ai_engine

# Create database tables
models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="Women Safety Analysis API")

# Configure CORS for frontend access
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.post("/api/analyze", response_model=schemas.PostResponse)
def analyze_and_store_post(post: schemas.PostCreate, db: Session = Depends(get_db)):
    """
    Receives post text, runs sentiment analysis, extracts location,
    and stores the result in database.
    """
    resolved_content = ai_engine.fetch_or_simulate_post(post.content)
    
    sentiment = ai_engine.analyze_sentiment(resolved_content)
    location = ai_engine.extract_location(resolved_content)
    
    db_post = models.Post(
        content=resolved_content,
        location=location,
        safe_status=sentiment,
        platform=post.platform
    )
    
    db.add(db_post)
    db.commit()
    db.refresh(db_post)
    return db_post

@app.get("/api/posts", response_model=List[schemas.PostResponse])
def get_posts(skip: int = 0, limit: int = 1000, db: Session = Depends(get_db)):
    """
    Retrieve all analyzed posts for the map visualization.
    """
    posts = db.query(models.Post).offset(skip).limit(limit).all()
    return posts

@app.get("/api/stats")
def get_stats(db: Session = Depends(get_db)):
    """
    Retrieve statistics for dashboard charts.
    """
    # Total count by sentiment
    sentiment_counts = {
        "Safe": db.query(models.Post).filter(models.Post.safe_status == "Safe").count(),
        "Neutral": db.query(models.Post).filter(models.Post.safe_status == "Neutral").count(),
        "Unsafe": db.query(models.Post).filter(models.Post.safe_status == "Unsafe").count(),
    }
    
    # City-wise unsafe reports
    unsafe_by_location = db.query(
        models.Post.location, func.count(models.Post.id)
    ).filter(
        models.Post.safe_status == "Unsafe",
        models.Post.location.is_not(None)
    ).group_by(models.Post.location).order_by(func.count(models.Post.id).desc()).limit(10).all()
    
    city_unsafe_stats = {loc: count for loc, count in unsafe_by_location}
    
    # Monthly trend
    posts = db.query(models.Post.timestamp, models.Post.safe_status).all()
    monthly_trend = {}
    for p in posts:
        month_str = p.timestamp.strftime("%Y-%m")
        if month_str not in monthly_trend:
            monthly_trend[month_str] = {"Safe": 0, "Neutral": 0, "Unsafe": 0}
        monthly_trend[month_str][p.safe_status] += 1
        
    monthly_trend_sorted = {k: monthly_trend[k] for k in sorted(monthly_trend.keys())}
    
    return {
        "sentiment_distribution": sentiment_counts,
        "city_unsafe_reports": city_unsafe_stats,
        "monthly_trend": monthly_trend_sorted
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
