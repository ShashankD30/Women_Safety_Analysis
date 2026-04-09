import database
import models
import ai_engine
import random
from datetime import datetime, timedelta
from seed_data import CITIES_WEIGHTED, PLATFORMS

MORE_UNSAFE_TEMPLATES = [
    "I was followed by a creepy man on my way home in {location}. Very unsafe!",
    "Someone groped me in a crowded market in {location}. Pls be careful.",
    "The streetlights were out in {location} and a group of guys threatened me.",
    "Experienced severe harassment from an auto driver in {location} today.",
    "Almost got robbed and attacked near the metro station in {location}.",
    "Saw someone getting catcalled and stalked in {location} broad daylight.",
    "Very scary moment in {location}, a car kept slowly following me.",
    "Avoid the east side of {location} after dark, completely unsafe and dangerous.",
    "A guy tried to inappropriate touch me in the bus at {location}.",
    "Violence and abuse against women is increasing in {location}, feeling terrified."
]

def add_unsafe_records():
    db = database.SessionLocal()
    print("Adding 300 unsafe posts...")
    posts_to_add = []
    
    for _ in range(300):
        loc = random.choice(CITIES_WEIGHTED)
        content = random.choice(MORE_UNSAFE_TEMPLATES).format(location=loc)
        
        # Test our new engine!
        sentiment = ai_engine.analyze_sentiment(content)
        extracted_loc = ai_engine.extract_location(content) or loc
        
        # Recent data within the last month to make a spike
        days_ago = random.randint(0, 30)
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
    print("Successfully added 300 unsafe records!")

if __name__ == "__main__":
    add_unsafe_records()
