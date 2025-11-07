
from flask import Flask, render_template, jsonify, send_from_directory
import pandas as pd

app = Flask(__name__)

@app.route('/assets/<path:filename>')
def custom_static(filename):
    return send_from_directory('assets', filename)

@app.route('/images/<path:filename>')
def image_static(filename):
    return send_from_directory('images', filename)

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/boxplot")
def boxplot():
    return render_template("boxplot.html")

@app.route("/linechart")
def linechart():
    return render_template("linechart.html")

@app.route("/back")
def back():
    return render_template("back.html")

@app.route('/mortality_by_sales_level')
def mortality_by_sales_level():
    df_sales = pd.read_csv("static/data/nics-latest.csv")
    df_sales = df_sales[df_sales["year"].between(2022, 2022)] 


    state_abbr = {
        'Alabama': 'AL', 'Alaska': 'AK', 'Arizona': 'AZ', 'Arkansas': 'AR', 'California': 'CA',
        'Colorado': 'CO', 'Connecticut': 'CT', 'Delaware': 'DE', 'District of Columbia': 'DC',
        'Florida': 'FL', 'Georgia': 'GA', 'Hawaii': 'HI', 'Idaho': 'ID', 'Illinois': 'IL',
        'Indiana': 'IN', 'Iowa': 'IA', 'Kansas': 'KS', 'Kentucky': 'KY', 'Louisiana': 'LA',
        'Maine': 'ME', 'Maryland': 'MD', 'Massachusetts': 'MA', 'Michigan': 'MI', 'Minnesota': 'MN',
        'Mississippi': 'MS', 'Missouri': 'MO', 'Montana': 'MT', 'Nebraska': 'NE', 'Nevada': 'NV',
        'New Hampshire': 'NH', 'New Jersey': 'NJ', 'New Mexico': 'NM', 'New York': 'NY',
        'North Carolina': 'NC', 'North Dakota': 'ND', 'Ohio': 'OH', 'Oklahoma': 'OK',
        'Oregon': 'OR', 'Pennsylvania': 'PA', 'Rhode Island': 'RI', 'South Carolina': 'SC',
        'South Dakota': 'SD', 'Tennessee': 'TN', 'Texas': 'TX', 'Utah': 'UT', 'Vermont': 'VT',
        'Virginia': 'VA', 'Washington': 'WA', 'West Virginia': 'WV', 'Wisconsin': 'WI', 'Wyoming': 'WY'
    }

    df_sales["abbr"] = df_sales["state"].map(state_abbr)
    df_sales = df_sales.dropna(subset=["abbr"])

    sales_total = df_sales.groupby("abbr")["total_adjusted"].sum().reset_index()
    sales_total.columns = ["state", "total_sales"]
    sales_total["level"] = pd.qcut(sales_total["total_sales"], 3, labels=["Low", "Medium", "High"])


    df_death = pd.read_csv("static/data/data-table.csv")
    df_death = df_death[df_death["YEAR"] == 2022][["state", "RATE"]]


    merged = pd.merge(sales_total, df_death, on="state", how="inner")


    result = {
        "x": merged["level"].tolist(),
        "y": merged["RATE"].tolist(),
        "state": merged["state"].tolist()
    }

    return jsonify(result)

@app.route("/data")
def get_gun_data():
    import numpy as np
    df = pd.read_csv("static/data/nics-latest.csv")
    df['total_adjusted'] = df['total_adjusted'].replace({np.nan: None})
    df["year_month"] = df["year"].astype(str) + "-" + df["month"].astype(str).str.zfill(2)

    result = {}

    for state in df["state"].dropna().unique():
        state_df = df[df["state"] == state]
        records = state_df[["year_month", "total_adjusted"]].dropna()
        result[state] = [
            {"date": row["year_month"], "total": row["total_adjusted"]} for _, row in records.iterrows()
        ]

    usa_df = df.groupby("year_month")["total_adjusted"].sum().reset_index()
    usa_df['total_adjusted'] = usa_df['total_adjusted'].replace({np.nan: None})
    result["USA"] = [
        {"date": row["year_month"], "total": row["total_adjusted"]} for _, row in usa_df.iterrows()
    ]

    return jsonify(result)

@app.route("/barchart")
def barchart():
    return render_template("barchart.html")


@app.route("/sunburst")
def sunburst():
    return render_template("sunburst.html")


@app.route("/map")
def map():
    return render_template("map.html")


processed_data = None
national_ratios_calculated = {} # 用於顯示網頁上方文本的全國比例（從各州數據匯總）

def load_and_process_data():
    """
    載入並處理 data.csv 檔案。
    計算各州（包括 'United States' 行）全年長槍/短槍的調整後銷售總和及比例，
    並計算從所有單獨州份匯總的全國比例。
    """
    global processed_data, national_ratios_calculated

    try:
        df =pd.read_csv("static/data/nics-latest.csv")

        # 將可能存在的空值 (例如 District of Columbia, Hawaii, Mariana Islands, Virgin Islands 的 long_gun_adjusted) 替換為 0
        df['handgun_adjusted'] = pd.to_numeric(df['handgun_adjusted'], errors='coerce').fillna(0)
        df['long_gun_adjusted'] = pd.to_numeric(df['long_gun_adjusted'], errors='coerce').fillna(0)
        df['total_adjusted'] = pd.to_numeric(df['total_adjusted'], errors='coerce').fillna(0)

        # 彙總所有州（包括 'United States' 行）的全年數據
        # 如果 'United States' 行是預先計算好的總計，我們直接使用它
        # 否則，這裡將重新計算所有州的總和
        state_yearly_sales = df.groupby('state')[['handgun_adjusted', 'long_gun_adjusted']].sum().reset_index()

        # 計算各州長槍/短槍比例
        state_yearly_sales['total_adjusted_guns'] = state_yearly_sales['handgun_adjusted'] + state_yearly_sales['long_gun_adjusted']
        state_yearly_sales['handgun_ratio'] = state_yearly_sales['handgun_adjusted'] / state_yearly_sales['total_adjusted_guns']
        state_yearly_sales['long_gun_ratio'] = state_yearly_sales['long_gun_adjusted'] / state_yearly_sales['total_adjusted_guns']

        # 處理總銷售量為0的州，避免除以零產生 NaN 或 inf
        state_yearly_sales.loc[state_yearly_sales['total_adjusted_guns'] == 0, ['handgun_ratio', 'long_gun_ratio']] = 0

        # 計算所有單獨州份（排除 'United States' 行）的全國比例
        # 這個比例將用於網頁上方的文本顯示
        df_individual_states = df[df['state'] != 'United States'].copy()
        national_total_handguns_sum = df_individual_states['handgun_adjusted'].sum()
        national_total_long_guns_sum = df_individual_states['long_gun_adjusted'].sum()
        national_total_guns_sum = national_total_handguns_sum + national_total_long_guns_sum

        national_ratios_calculated['handgun_ratio'] = national_total_handguns_sum / national_total_guns_sum if national_total_guns_sum > 0 else 0
        national_ratios_calculated['long_gun_ratio'] = national_total_long_guns_sum / national_total_guns_sum if national_total_guns_sum > 0 else 0

        processed_data = state_yearly_sales.to_dict(orient='records')
        print("數據處理完成。")
        print(f"從各州匯總的全國長槍比例: {national_ratios_calculated['long_gun_ratio']:.2%}")
        print(f"從各州匯總的全國短槍比例: {national_ratios_calculated['handgun_ratio']:.2%}")

    except Exception as e:
        print(f"載入或處理資料時發生錯誤: {e}")
        processed_data = [] # 確保即使出錯也能返回空列表

# 在應用啟動時載入並處理資料
with app.app_context():
    load_and_process_data()

@app.route('/stack')
def stack():
    states_for_dropdown = sorted([
        d['state'] for d in processed_data
        if d['total_adjusted_guns'] > 0 or d['state'] == 'United States'
    ])
    return render_template('stack.html', states=states_for_dropdown)

@app.route('/get_chart_data')
def get_chart_data():
    global processed_data, national_ratios_calculated
    if processed_data is None:
        load_and_process_data()

    return jsonify({
        'data': processed_data,
        'nationalRatios': national_ratios_calculated
    })

if __name__ == "__main__":
    app.run(debug=True)
