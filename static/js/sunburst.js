const regionMap = {
  "Connecticut": "Northeast", "Maine": "Northeast", "Massachusetts": "Northeast",
  "New Hampshire": "Northeast", "Rhode Island": "Northeast", "Vermont": "Northeast",
  "New Jersey": "Northeast", "New York": "Northeast", "Pennsylvania": "Northeast",
  "Illinois": "Midwest", "Indiana": "Midwest", "Michigan": "Midwest", "Ohio": "Midwest", "Wisconsin": "Midwest",
  "Iowa": "Midwest", "Kansas": "Midwest", "Minnesota": "Midwest", "Missouri": "Midwest",
  "Nebraska": "Midwest", "North Dakota": "Midwest", "South Dakota": "Midwest",
  "Delaware": "South", "Florida": "South", "Georgia": "South", "Maryland": "South",
  "North Carolina": "South", "South Carolina": "South", "Virginia": "South",
  "District of Columbia": "South", "West Virginia": "South", "Alabama": "South",
  "Kentucky": "South", "Mississippi": "South", "Tennessee": "South", "Arkansas": "South",
  "Louisiana": "South", "Oklahoma": "South", "Texas": "South",
  "Arizona": "West", "Colorado": "West", "Idaho": "West", "Montana": "West",
  "Nevada": "West", "New Mexico": "West", "Utah": "West", "Wyoming": "West",
  "Alaska": "West", "California": "West", "Hawaii": "West", "Oregon": "West", "Washington": "West"
};

const csvUrl = "/static/data/nics-latest.csv";

fetch(csvUrl)
  .then(res => res.text())
  .then(text => {
    const rows = text.trim().split("\n").map(r => r.split(","));
    const header = rows[0];
    const yearIdx = header.indexOf("year");
    const stateIdx = header.indexOf("state");
    const hgIdx = header.indexOf("handgun_adjusted");
    const lgIdx = header.indexOf("long_gun_adjusted");

    const stateMap = {};
    const skipStates = ["United States"];

    rows.slice(1).forEach(row => {
      const state = row[stateIdx].trim().replace(/\r/g, "");
      if (skipStates.includes(state)) return;
      if (row[yearIdx] !== "2022") return;

      const hg = parseFloat(row[hgIdx]) || 0;
      const lg = parseFloat(row[lgIdx]) || 0;
      const region = regionMap[state] || "Other";

      if (!stateMap[state]) {
        stateMap[state] = { region, handgun: 0, longgun: 0 };
      }

      stateMap[state].handgun += hg;
      stateMap[state].longgun += lg;
    });

    const labels = [];
    const parents = [];
    const values = [];

    const regionTotals = {};
    for (const state in stateMap) {
      const { region, handgun, longgun } = stateMap[state];
      const total = handgun + longgun;

      if (!regionTotals[region]) regionTotals[region] = 0;
      regionTotals[region] += total;
    }

    const usaTotal = Object.values(regionTotals).reduce((sum, val) => sum + val, 0);

    // USA 層
    labels.push("USA");
    parents.push("");
    values.push(usaTotal);

    // Region 層
    for (const region in regionTotals) {
      labels.push(`Region: ${region}`);
      parents.push("USA");
      values.push(regionTotals[region]);
    }

    // State + 槍種層
    for (const state in stateMap) {
      const { region, handgun, longgun } = stateMap[state];
      const total = handgun + longgun;
      const regionLabel = `Region: ${region}`;

      labels.push(state);
      parents.push(regionLabel);
      values.push(total);

      labels.push(`Handgun - ${state}`);
      parents.push(state);
      values.push(handgun);

      labels.push(`Long Gun - ${state}`);
      parents.push(state);
      values.push(longgun);
    }

    Plotly.newPlot("sunburst", [{
      type: "sunburst",
      labels,
      parents,
      values,
      branchvalues: "total",
      hovertemplate: "%{label}<br>數量: %{value}<extra></extra>",
      textinfo: "label+value+percent parent",
      insidetextorientation: "radial"
    }], {
      margin: { t: 30, l: 0, r: 0, b: 0 },
      width: 1000,
      height: 1000
    });
  });

