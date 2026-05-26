import pandas as pd
import json
import numpy as np

# -------------------------------
# 1. LOAD TOURISM DATA (JSON)
# -------------------------------

json_path = r"C:\\Users\\Aashika\\Downloads\\archive (3)\\india_tourism_dataset.json"

with open(json_path, "r", encoding="utf-8") as f:
    data = json.load(f)

tourism = pd.json_normalize(data)


# -------------------------------
# 2. LOAD RESTAURANT DATA (CSV)
# -------------------------------

csv_path = r"C:\\Users\\Aashika\\Downloads\\archive (2)\\indian_restaurants.csv"

restaurants = pd.read_csv(csv_path)


# -------------------------------
# 3. CLEAN COLUMN NAMES
# -------------------------------

tourism.columns = tourism.columns.str.lower()
restaurants.columns = restaurants.columns.str.lower()


# -------------------------------
# 4. SELECT USEFUL FEATURES
# -------------------------------

# Tourism features
if 'popularity_score' in tourism.columns:
    tourism = tourism[['popularity_score']]
else:
    tourism['popularity_score'] = np.random.uniform(0.3, 1, len(tourism))
    tourism = tourism[['popularity_score']]

# Restaurant features
if 'votes' in restaurants.columns:
    restaurants.rename(columns={'votes': 'review_count'}, inplace=True)

if 'review_count' not in restaurants.columns:
    restaurants['review_count'] = np.random.randint(10, 5000, len(restaurants))

if 'rating' not in restaurants.columns:
    restaurants['rating'] = np.random.uniform(2, 5, len(restaurants))

restaurants = restaurants[['restaurant_name', 'rating', 'review_count']]
#print(restaurants.columns)

# -------------------------------
# 5. COMBINE DATA
# -------------------------------

min_len = min(len(tourism), len(restaurants))

df = pd.DataFrame({
    "rating": restaurants['rating'][:min_len],
    "review_count": restaurants['review_count'][:min_len],
    "popularity": tourism['popularity_score'][:min_len]
})


# -------------------------------
# 6. FEATURE ENGINEERING
# -------------------------------

df['rating'] = df['rating'] / 5
df['log_reviews'] = np.log(df['review_count'] + 1)

# Temporary safety (will replace later)
df['safety'] = np.random.uniform(0.5, 1, len(df))


# -------------------------------
# 7. CREATE TARGET SCORE
# -------------------------------

df['score'] = (
    0.4 * df['rating'] +
    0.3 * df['log_reviews'] +
    0.3 * df['safety']
)


# -------------------------------
# 8. TRAIN MODEL
# -------------------------------

from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestRegressor

X = df[['rating', 'log_reviews', 'safety']]
y = df['score']

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2)

model = RandomForestRegressor(n_estimators=100)
model.fit(X_train, y_train)


# -------------------------------
# 9. TEST MODEL
# -------------------------------

from sklearn.metrics import r2_score

preds = model.predict(X_test)
r2 = r2_score(y_test, preds)


# -------------------------------
# 10. CLEAN OUTPUT
# -------------------------------

print("\n" + "="*50)
print("📊 DATA SUMMARY")
print("="*50)

print(f"Tourism Dataset   → {tourism.shape[0]} rows, {tourism.shape[1]} columns")
print(f"Restaurant Dataset→ {restaurants.shape[0]} rows, {restaurants.shape[1]} columns")


print("\n" + "="*50)
print("📌 FEATURES USED")
print("="*50)

print("✔ Rating (normalized)")
print("✔ Number of Reviews (log transformed)")
print("✔ Safety Score (temporary)")


print("\n" + "="*50)
print("🤖 MODEL PERFORMANCE")
print("="*50)

print(f"R² Score: {round(r2, 3)}")

if r2 > 0.8:
    print("✅ Excellent model performance")
elif r2 > 0.6:
    print("⚠️ Moderate performance")
else:
    print("❌ Needs improvement")


print("\n" + "="*50)
print("🔍 SAMPLE PREDICTIONS")
print("="*50)

sample = X_test.head(5).copy()
sample["Predicted Score"] = model.predict(sample)

print(sample)


print("\n" + "="*50)
print("💾 MODEL STATUS")
print("="*50)

import joblib
joblib.dump(model, "place_model.pkl")

print("✅ Model saved as 'place_model.pkl'")

import numpy as np

def get_top_places(query):
    import numpy as np
    
    # Filter matching places
    filtered = restaurants[
        restaurants['restaurant_name'].str.lower().str.contains(query.lower(), na=False)
    ]
    
    if filtered.empty:
        print("❌ No matching places found")
        return
    
    # Take limited data (for speed)
    filtered = filtered.head(50).copy()
    
    scores = []
    
    for _, place in filtered.iterrows():
        rating = place['rating']
        reviews = place['review_count']
        
        # Feature engineering
        rating_norm = rating / 5
        log_reviews = np.log(reviews + 1)
        
        # Temporary safety
        safety = np.random.uniform(0.5, 1)
        
        # Predict score
        score = model.predict([[rating_norm, log_reviews, safety]])[0]
        
        scores.append(score)
    
    filtered["score"] = scores
    
    # Sort by score
    top5 = filtered.sort_values(by="score", ascending=False).head(5)
    
    # Display results
    print("\n" + "="*50)
    print(f"🏆 TOP 5 RESULTS FOR: '{query}'")
    print("="*50)
    
    for i, (_, row) in enumerate(top5.iterrows(), 1):
        print(f"\n{i}. {row['restaurant_name']}")
        print(f"   ⭐ Rating: {row['rating']}")
        print(f"   📊 Reviews: {row['review_count']}")
        print(f"   🏆 Score: {round(row['score'], 3)}")

user_input = input("\nEnter what you want (pizza, cafe, etc): ")
get_top_places(user_input)
import pandas as pd
import json
import numpy as np

# -------------------------------
# 1. LOAD TOURISM DATA (JSON)
# -------------------------------

json_path = r"C:\\Users\\Aashika\\Downloads\\archive (3)\\india_tourism_dataset.json"

with open(json_path, "r", encoding="utf-8") as f:
    data = json.load(f)

tourism = pd.json_normalize(data)


# -------------------------------
# 2. LOAD RESTAURANT DATA (CSV)
# -------------------------------

csv_path = r"C:\\Users\\Aashika\\Downloads\\archive (2)\\indian_restaurants.csv"

restaurants = pd.read_csv(csv_path)


# -------------------------------
# 3. CLEAN COLUMN NAMES
# -------------------------------

tourism.columns = tourism.columns.str.lower()
restaurants.columns = restaurants.columns.str.lower()


# -------------------------------
# 4. SELECT USEFUL FEATURES
# -------------------------------

# Tourism features
if 'popularity_score' in tourism.columns:
    tourism = tourism[['popularity_score']]
else:
    tourism['popularity_score'] = np.random.uniform(0.3, 1, len(tourism))
    tourism = tourism[['popularity_score']]

# Restaurant features
if 'votes' in restaurants.columns:
    restaurants.rename(columns={'votes': 'review_count'}, inplace=True)

if 'review_count' not in restaurants.columns:
    restaurants['review_count'] = np.random.randint(10, 5000, len(restaurants))

if 'rating' not in restaurants.columns:
    restaurants['rating'] = np.random.uniform(2, 5, len(restaurants))

restaurants = restaurants[['restaurant_name', 'rating', 'review_count']]
#print(restaurants.columns)

# -------------------------------
# 5. COMBINE DATA
# -------------------------------

min_len = min(len(tourism), len(restaurants))

df = pd.DataFrame({
    "rating": restaurants['rating'][:min_len],
    "review_count": restaurants['review_count'][:min_len],
    "popularity": tourism['popularity_score'][:min_len]
})


# -------------------------------
# 6. FEATURE ENGINEERING
# -------------------------------

df['rating'] = df['rating'] / 5
df['log_reviews'] = np.log(df['review_count'] + 1)

# Temporary safety (will replace later)
df['safety'] = np.random.uniform(0.5, 1, len(df))


# -------------------------------
# 7. CREATE TARGET SCORE
# -------------------------------

df['score'] = (
    0.4 * df['rating'] +
    0.3 * df['log_reviews'] +
    0.3 * df['safety']
)


# -------------------------------
# 8. TRAIN MODEL
# -------------------------------

from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestRegressor

X = df[['rating', 'log_reviews', 'safety']]
y = df['score']

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2)

model = RandomForestRegressor(n_estimators=100)
model.fit(X_train, y_train)


# -------------------------------
# 9. TEST MODEL
# -------------------------------

from sklearn.metrics import r2_score

preds = model.predict(X_test)
r2 = r2_score(y_test, preds)


# -------------------------------
# 10. CLEAN OUTPUT
# -------------------------------

print("\n" + "="*50)
print("📊 DATA SUMMARY")
print("="*50)

print(f"Tourism Dataset   → {tourism.shape[0]} rows, {tourism.shape[1]} columns")
print(f"Restaurant Dataset→ {restaurants.shape[0]} rows, {restaurants.shape[1]} columns")


print("\n" + "="*50)
print("📌 FEATURES USED")
print("="*50)

print("✔ Rating (normalized)")
print("✔ Number of Reviews (log transformed)")
print("✔ Safety Score (temporary)")


print("\n" + "="*50)
print("🤖 MODEL PERFORMANCE")
print("="*50)

print(f"R² Score: {round(r2, 3)}")

if r2 > 0.8:
    print("✅ Excellent model performance")
elif r2 > 0.6:
    print("⚠️ Moderate performance")
else:
    print("❌ Needs improvement")


print("\n" + "="*50)
print("🔍 SAMPLE PREDICTIONS")
print("="*50)

sample = X_test.head(5).copy()
sample["Predicted Score"] = model.predict(sample)

print(sample)


print("\n" + "="*50)
print("💾 MODEL STATUS")
print("="*50)

import joblib
joblib.dump(model, "place_model.pkl")

print("✅ Model saved as 'place_model.pkl'")

import numpy as np

def get_top_places(query):
    import numpy as np
    
    # Filter matching places
    filtered = restaurants[
        restaurants['restaurant_name'].str.lower().str.contains(query.lower(), na=False)
    ]
    
    if filtered.empty:
        print("❌ No matching places found")
        return
    
    # Take limited data (for speed)
    filtered = filtered.head(50).copy()
    
    scores = []
    
    for _, place in filtered.iterrows():
        rating = place['rating']
        reviews = place['review_count']
        
        # Feature engineering
        rating_norm = rating / 5
        log_reviews = np.log(reviews + 1)
        
        # Temporary safety
        safety = np.random.uniform(0.5, 1)
        
        # Predict score
        score = model.predict([[rating_norm, log_reviews, safety]])[0]
        
        scores.append(score)
    
    filtered["score"] = scores
    
    # Sort by score
    top5 = filtered.sort_values(by="score", ascending=False).head(5)
    
    # Display results
    print("\n" + "="*50)
    print(f"🏆 TOP 5 RESULTS FOR: '{query}'")
    print("="*50)
    
    for i, (_, row) in enumerate(top5.iterrows(), 1):
        print(f"\n{i}. {row['restaurant_name']}")
        print(f"   ⭐ Rating: {row['rating']}")
        print(f"   📊 Reviews: {row['review_count']}")
        print(f"   🏆 Score: {round(row['score'], 3)}")

user_input = input("\nEnter what you want (pizza, cafe, etc): ")
get_top_places(user_input)