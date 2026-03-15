"""
Market Sentinel AI — Python Analytics Microservice
Provides ML-based predictive endpoints called by the frontend or edge functions.
All predictions are derived strictly from user-provided parameters.
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
import os
from dotenv import load_dotenv

load_dotenv()
app = Flask(__name__)
CORS(app)


def _require_fields(data: dict, fields: list) -> tuple[dict | None, str | None]:
    missing = [f for f in fields if f not in data or data[f] is None]
    if missing:
        return None, f"Missing required fields: {', '.join(missing)}"
    return {f: float(data[f]) for f in fields}, None


@app.route('/health', methods=['GET'])
def health():
    return jsonify({'status': 'ok', 'service': 'market-sentinel-ai'})


@app.route('/predict/optimal-price', methods=['POST'])
def predict_optimal_price():
    """
    Calculates optimal selling price using cost-plus model adjusted by
    competitive pressure and sentiment signal.
    Required: production_cost, target_margin, competitor_price, sentiment_score
    """
    data = request.get_json()
    params, err = _require_fields(data, ['production_cost', 'target_margin', 'competitor_price', 'sentiment_score'])
    if err:
        return jsonify({'error': err}), 400

    cost = params['production_cost']
    margin = params['target_margin'] / 100
    comp_price = params['competitor_price']
    sentiment = params['sentiment_score']

    base_price = cost / (1 - margin)
    sentiment_adj = 1 + (sentiment - 0.5) * 0.2
    competitive_adj = 1.05 if comp_price > base_price else 0.97
    optimal = round(base_price * sentiment_adj * competitive_adj, 2)

    return jsonify({
        'optimal_price': optimal,
        'base_price': round(base_price, 2),
        'price_vs_competitor': round(((optimal - comp_price) / comp_price) * 100, 1)
    })


@app.route('/predict/drop-probability', methods=['POST'])
def predict_drop_probability():
    """
    Logistic regression approximation for competitor price drop probability.
    Required: competitor_price, production_cost, demand_index, sentiment_score
    """
    data = request.get_json()
    params, err = _require_fields(data, ['competitor_price', 'production_cost', 'demand_index', 'sentiment_score'])
    if err:
        return jsonify({'error': err}), 400

    comp_price = params['competitor_price']
    cost = params['production_cost']
    demand = params['demand_index']
    sentiment = params['sentiment_score']

    margin = (comp_price - cost) / comp_price
    # Logistic regression: z = intercept + weighted features
    z = -2.5 + (1 - sentiment) * 3.0 + (demand / 100) * 1.5 - margin * 4.0
    prob = round(1 / (1 + np.exp(-z)) * 100, 1)

    return jsonify({
        'drop_probability': prob,
        'risk_level': 'high' if prob > 60 else 'medium' if prob > 35 else 'low'
    })


@app.route('/predict/demand-change', methods=['POST'])
def predict_demand_change():
    """
    Predicts expected demand change (%) based on price advantage, sentiment, quality.
    Required: competitor_price, optimal_price, sentiment_score, demand_index, quality_rating
    """
    data = request.get_json()
    params, err = _require_fields(data, ['competitor_price', 'optimal_price', 'sentiment_score', 'demand_index', 'quality_rating'])
    if err:
        return jsonify({'error': err}), 400

    price_advantage = ((params['competitor_price'] - params['optimal_price']) / params['competitor_price']) * 100
    sentiment_boost = (params['sentiment_score'] - 0.5) * 20
    quality_boost = (params['quality_rating'] - 3) * 5
    baseline_adj = (params['demand_index'] - 50) * 0.3

    demand_change = round(price_advantage + sentiment_boost + quality_boost + baseline_adj, 1)

    return jsonify({
        'demand_change_pct': demand_change,
        'direction': 'increase' if demand_change > 0 else 'decrease'
    })


@app.route('/predict/opportunity-score', methods=['POST'])
def predict_opportunity_score():
    """
    Calculates market opportunity score using user-defined weights.
    Required: neg_review_freq, price_change_pct, demand_trend, w1, w2, w3
    """
    data = request.get_json()
    params, err = _require_fields(data, ['neg_review_freq', 'price_change_pct', 'demand_trend', 'w1', 'w2', 'w3'])
    if err:
        return jsonify({'error': err}), 400

    raw = (
        params['w1'] * params['neg_review_freq'] +
        params['w2'] * abs(params['price_change_pct']) +
        params['w3'] * params['demand_trend']
    )
    score = round(min(100, max(0, raw)), 1)

    return jsonify({
        'opportunity_score': score,
        'tier': 'high' if score > 70 else 'medium' if score > 40 else 'low'
    })


@app.route('/predict/full-analysis', methods=['POST'])
def full_analysis():
    """
    Runs all predictive models in one call.
    Required: all parameters from all individual endpoints + weights + signals
    """
    data = request.get_json()
    required = [
        'production_cost', 'target_margin', 'competitor_price',
        'sentiment_score', 'demand_index', 'quality_rating',
        'neg_review_freq', 'price_change_pct', 'demand_trend',
        'w1', 'w2', 'w3'
    ]
    params, err = _require_fields(data, required)
    if err:
        return jsonify({'error': err}), 400

    # Optimal price
    cost, margin = params['production_cost'], params['target_margin'] / 100
    comp = params['competitor_price']
    sentiment = params['sentiment_score']
    base = cost / (1 - margin)
    optimal = round(base * (1 + (sentiment - 0.5) * 0.2) * (1.05 if comp > base else 0.97), 2)

    # Drop probability
    margin_ratio = (comp - cost) / comp
    z = -2.5 + (1 - sentiment) * 3.0 + (params['demand_index'] / 100) * 1.5 - margin_ratio * 4.0
    drop_prob = round(1 / (1 + np.exp(-z)) * 100, 1)

    # Demand change
    price_adv = ((comp - optimal) / comp) * 100
    demand_change = round(price_adv + (sentiment - 0.5) * 20 + (params['quality_rating'] - 3) * 5 + (params['demand_index'] - 50) * 0.3, 1)

    # Opportunity score
    raw_opp = params['w1'] * params['neg_review_freq'] + params['w2'] * abs(params['price_change_pct']) + params['w3'] * params['demand_trend']
    opp_score = round(min(100, max(0, raw_opp)), 1)

    # Recommendations
    recs = []
    price_diff_pct = (optimal - comp) / comp * 100
    if price_diff_pct > 5:
        recs.append(f"Reduce price by {price_diff_pct:.1f}% to reach competitive threshold (${comp * 1.02:.2f})")
    elif price_diff_pct < -5:
        recs.append(f"Price advantage of {abs(price_diff_pct):.1f}% — consider premium positioning")
    if drop_prob > 60:
        recs.append(f"{drop_prob}% competitor drop probability — prepare defensive pricing within 7 days")
    if sentiment < 0.45:
        recs.append(f"Sentiment {sentiment*100:.0f}% below threshold — resolve top complaints to recover NPS")
    if params['quality_rating'] < 3.5:
        recs.append(f"Quality {params['quality_rating']}/5 is low — launch feature improvement sprint")
    if demand_change > 10:
        recs.append(f"Projected {demand_change}% demand increase — scale inventory and marketing now")
    if opp_score > 70:
        recs.append(f"High opportunity score ({opp_score}) — consider launching premium product variant")

    return jsonify({
        'optimal_price': optimal,
        'drop_probability': drop_prob,
        'demand_change_pct': demand_change,
        'opportunity_score': opp_score,
        'recommendations': recs
    })


if __name__ == '__main__':
    port = int(os.getenv('PORT', 8000))
    app.run(host='0.0.0.0', port=port, debug=False)
