from flask import Flask, render_template, request, jsonify
import pandas as pd
import os
from openai import OpenAI

# Configure application
app = Flask(__name__)

# Load the synthetic dataset
df = pd.read_csv("data.csv")

# Function that simulates the change in price depending on variables coming from the dataset and user


def simulate_price_change(new_price, old_price, old_volume, cost, elasticity):

    # Calculates the percent change in price
    pct_change_price = (new_price - old_price) / old_price

    # Calculates percent change in volume based on elasticity
    pct_change_volume = elasticity * pct_change_price

    # Calculates new volume by multiplying old (original) volume by the percent change
    new_volume = old_volume * (1 + pct_change_volume)

    old_revenue = old_price * old_volume
    new_revenue = new_price * new_volume
    new_margin = new_revenue - (cost * new_volume)

    return new_volume, old_revenue, new_revenue, new_margin

# Homepage route


@app.route("/")
def index():
    procedures = df["procedure"].tolist()
    return render_template("index.html", procedures=procedures)

# Simulation endpoint


@app.route("/simulate", methods=["POST"])
def simulate():
    data = request.json
    procedure = data["procedure"]
    new_price = float(data["price"])
    elasticity = float(data["elasticity"])

    # Retrives matching row from dataset
    row = df[df["procedure"] == procedure].iloc[0]

    # Core simulation logic
    new_volume, old_rev, new_rev, margin = simulate_price_change(
        new_price=new_price,
        old_price=row["price"],
        old_volume=row["volume"],
        cost=row["cost"],
        elasticity=elasticity
    )

    # Returns results to the frontend
    return jsonify({
        "procedure": procedure,
        "old_price": float(row["price"]),
        "new_price": float(new_price),
        "old_volume": float(row["volume"]),
        "new_volume": float(new_volume),
        "old_revenue": float(old_rev),
        "new_revenue": float(new_rev),
        "new_margin": float(margin)
    })
# Scenario comparison endpoint


@app.route("/scenario", methods=["POST"])
def scenario():
    data = request.json
    procedure = data["procedure"]
    elasticity = float(data["elasticity"])

    # Retrieves baseline values
    row = df[df["procedure"] == procedure].iloc[0]
    base_price = float(row["price"])
    volume = float(row["volume"])
    cost = float(row["cost"])

    # Define the different scenarios
    prices = {
        "Low": base_price * 0.9,
        "Base": base_price,
        "High": base_price * 1.1
    }

    results = {}

    # Computes metrics for each scenario
    for label, new_price in prices.items():
        pct_change_price = (new_price - base_price) / base_price
        pct_change_volume = elasticity * pct_change_price
        new_volume = volume * (1 + pct_change_volume)

        revenue = new_price * new_volume
        margin = revenue - (cost * new_volume)

        results[label] = {
            "price": float(new_price),
            "volume": float(new_volume),
            "revenue": float(revenue),
            "margin": float(margin)
        }

    return jsonify(results)


# OPENAI-Powered Scenario Explanation:
client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))


@app.post("/explain_scenario")
def explain_scenario():
    data = request.json

    # Creates an interpretable prompt
    prompt = f"""
    You are an economics expert. Provide a clear, concise explanation of the scenario comparison.

    Low:
        Price: {data['Low']['price']}
        Volume: {data['Low']['volume']}
        Revenue: {data['Low']['revenue']}
        Margin: {data['Low']['margin']}

    Base:
        Price: {data['Base']['price']}
        Volume: {data['Base']['volume']}
        Revenue: {data['Base']['revenue']}
        Margin: {data['Base']['margin']}

    High:
        Price: {data['High']['price']}
        Volume: {data['High']['volume']}
        Revenue: {data['High']['revenue']}
        Margin: {data['High']['margin']}

    Explain:
    - What changes across the scenarios
    - How elasticity appears to behave
    - Which scenario seems most financially favorable
    - Any important risks or trade-offs
    Keep the explanation 4–6 sentences.
    """
    # Calls OpenAI's Chat Completion API
    response = client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[{"role": "user", "content": prompt}]
    )

    explanation = response.choices[0].message.content
    return jsonify({"explanation": explanation})


# App Runner
if __name__ == "__main__":
    app.run(debug=True)
