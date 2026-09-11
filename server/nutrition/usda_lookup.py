import pandas as pd
import os

class USDANutrition:
    def __init__(self, csv_path='server/nutrition/usda_data.csv'):
        """
        Load USDA nutrition database.
        Download from: https://fdc.nal.usda.gov/download-datasets.html
        """
        if os.path.exists(csv_path):
            self.df = pd.read_csv(csv_path)
            print(f"✅ USDA database loaded: {len(self.df)} entries")
        else:
            print(f"⚠️ USDA CSV not found at {csv_path}")
            print("   Download from: https://fdc.nal.usda.gov/download-datasets.html")
            self.df = pd.DataFrame()  # Empty fallback

    def search_food(self, query: str):
        """Search for a food by name."""
        if self.df.empty:
            return []
        
        matches = self.df[self.df['description'].str.contains(query, case=False, na=False)]
        return matches.head(10).to_dict('records')

    def get_nutrition(self, food_name: str, weight_grams: float):
        """
        Get nutrition for a given food and weight.
        Returns: dict with calories, protein, fat, carbs
        """
        if self.df.empty:
            return {
                "error": "USDA database not loaded. Please download the CSV.",
                "food": food_name,
                "weight_g": weight_grams
            }

        # Find the best match
        match = self.df[self.df['description'].str.contains(food_name, case=False, na=False)]
        
        if match.empty:
            return {
                "error": f"No food found matching '{food_name}'",
                "food": food_name,
                "weight_g": weight_grams
            }

        row = match.iloc[0]
        
        # Default nutrient columns (adjust based on actual USDA CSV column names)
        # Typical columns: 'energy' (kcal), 'protein' (g), 'total lipid (fat)' (g), 'carbohydrate' (g)
        calories_per_100g = row.get('energy', 0) or row.get('Energy', 0) or 0
        protein_per_100g = row.get('protein', 0) or row.get('Protein', 0) or 0
        fat_per_100g = row.get('total lipid (fat)', 0) or row.get('Total lipid (fat)', 0) or 0
        carbs_per_100g = row.get('carbohydrate', 0) or row.get('Carbohydrate', 0) or 0

        # Scale to the given weight
        factor = weight_grams / 100

        return {
            "food": row.get('description', food_name),
            "weight_g": round(weight_grams, 2),
            "calories": round(calories_per_100g * factor, 2),
            "protein_g": round(protein_per_100g * factor, 2),
            "fat_g": round(fat_per_100g * factor, 2),
            "carbs_g": round(carbs_per_100g * factor, 2)
        }

# Quick test
if __name__ == "__main__":
    nutrition = USDANutrition()
    result = nutrition.get_nutrition("banana", 150)
    print(result)