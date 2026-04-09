import database
import models
import ai_engine
import random
from datetime import datetime, timedelta

SAFE_TEMPLATES = [
    "I feel incredibly safe walking around {location} at night. The new street lights and police patrols are doing a great job.",
    "{location} has really improved its safety measures for women. Kudos to local authorities!",
    "Just traveled through {location} alone and had absolutely no issues. The people were very helpful.",
    "The new women's safety app launched in {location} is amazing and makes me feel much more secure."
]

UNSAFE_TEMPLATES = [
    "Experienced harassment at a bus stop in {location} today. Needs better security!",
    "Avoid the dark alleys near the station in {location}. Very unsafe for women right now.",
    "Another incident of eve teasing reported in {location}. When will things change?",
    "Felt very threatened by a group of men following me in {location}. Stay safe everyone!"
]

NEUTRAL_TEMPLATES = [
    "Attending a safety awareness seminar in {location} tomorrow.",
    "Reading up on the new safety guidelines issued by {location} police.",
    "The weather in {location} is nice today, but always stay alert on your commutes.",
    "Does anyone know the emergency helpline number for {location}?"
]

CITIES_WEIGHTED = (
    ["Delhi"] * 20 + ["Mumbai"] * 15 + ["Bangalore"] * 12 + 
    ["Kolkata"] * 10 + ["Chennai"] * 8 + ["Hyderabad"] * 8 +
    ["Pune"] * 5 + ["Jaipur"] * 5 + ["Lucknow"] * 3 + ["Ahmedabad"] * 3 +
    ["Bhopal", "Patna", "Surat", "Kanpur", "Nagpur", "Indore", "Thane"]
)

PLATFORMS = ["Twitter", "Facebook", "Instagram", "Reddit"]

def seed_db():
    database.Base.metadata.create_all(bind=database.engine)
    db = database.SessionLocal()
    
    if db.query(models.Post).count() > 0:
        print("Database already seeded. Skipping.")
        return
        
    print("Seeding database with dummy data...")
    posts_to_add = []
    
    for _ in range(200):
        loc = random.choice(CITIES_WEIGHTED)
        category = random.choices(["Safe", "Unsafe", "Neutral"], weights=[0.3, 0.4, 0.3])[0]
        
        if category == "Safe":
            content = random.choice(SAFE_TEMPLATES).format(location=loc)
        elif category == "Unsafe":
            content = random.choice(UNSAFE_TEMPLATES).format(location=loc)
        else:
            content = random.choice(NEUTRAL_TEMPLATES).format(location=loc)
            
        sentiment = ai_engine.analyze_sentiment(content)
        extracted_loc = ai_engine.extract_location(content) or loc
        
        days_ago = random.randint(0, 180)
        timestamp = datetime.utcnow() - timedelta(days=days_ago)
        
        post = models.Post(
            content=content,
            location=extracted_loc,
            safe_status=sentiment,
            platform=random.choice(PLATFORMS),
            timestamp=timestamp
        )
        posts_to_add.append(post)
        
    db.add_all(posts_to_add)
    db.commit()
    print("Seeding completed successfully!")

if __name__ == "__main__":
    seed_db()
