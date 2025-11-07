const CONFIG = {
  dataUrl: "/static/data/nics-latest.csv",
  startYear: 2000,
  endYear: 2024
};

const stateAbbr = {
  "Alabama": "AL", "Alaska": "AK", "Arizona": "AZ", "Arkansas": "AR",
  "California": "CA", "Colorado": "CO", "Connecticut": "CT", "Delaware": "DE",
  "Florida": "FL", "Georgia": "GA", "Hawaii": "HI", "Idaho": "ID",
  "Illinois": "IL", "Indiana": "IN", "Iowa": "IA", "Kansas": "KS",
  "Kentucky": "KY", "Louisiana": "LA", "Maine": "ME", "Maryland": "MD",
  "Massachusetts": "MA", "Michigan": "MI", "Minnesota": "MN", "Mississippi": "MS",
  "Missouri": "MO", "Montana": "MT", "Nebraska": "NE", "Nevada": "NV",
  "New Hampshire": "NH", "New Jersey": "NJ", "New Mexico": "NM", "New York": "NY",
  "North Carolina": "NC", "North Dakota": "ND", "Ohio": "OH", "Oklahoma": "OK",
  "Oregon": "OR", "Pennsylvania": "PA", "Rhode Island": "RI", "South Carolina": "SC",
  "South Dakota": "SD", "Tennessee": "TN", "Texas": "TX", "Utah": "UT",
  "Vermont": "VT", "Virginia": "VA", "Washington": "WA", "West Virginia": "WV",
  "Wisconsin": "WI", "Wyoming": "WY", "District of Columbia": "DC"
};

class GunPurchaseVisualizer {
  constructor() {
    this.currentDataType = "handgun";
    this.plotlyChart = null;
    this.frames = [];
    this.sliderSteps = [];
    
    this.initVisualization();
  }

  async initVisualization() {
    try {
      const rows = await d3.csv(CONFIG.dataUrl);
      this.processData(rows);
      this.setupEventListeners();
    } catch (error) {
      console.error("數據載入失敗:", error);
      this.showError("無法載入數據，請稍後再試");
    }
  }

  processData(rows) {
    const filteredRows = rows.filter(row => {
      const year = parseInt(row.year);
      return year >= CONFIG.startYear && year <= CONFIG.endYear;
    });

    const yearStateData = {};
    filteredRows.forEach(row => {
      const year = row.year;
      const stateFull = row.state;
      const state = stateAbbr[stateFull];
      if (!state || !year) return;

      const handgun = parseFloat(row.handgun_adjusted) || 0;
      const long_gun = parseFloat(row.long_gun_adjusted) || 0;
      const total = handgun + long_gun;

      const key = `${year}_${state}`;
      if (!yearStateData[key]) {
        yearStateData[key] = {
          year: year,
          state: state,
          handgun: 0,
          long_gun: 0,
          total: 0
        };
      }
      yearStateData[key].handgun += handgun;
      yearStateData[key].long_gun += long_gun;
      yearStateData[key].total += total;
    });

    this.prepareAnimationFrames(yearStateData, filteredRows);
    this.initMap();
  }

  prepareAnimationFrames(yearStateData, filteredRows) {
    const years = [...new Set(filteredRows.map(r => r.year))].sort();
    
    years.forEach(year => {
      const states = [];
      const z_handgun = [];
      const z_long_gun = [];
      const z_total = [];

      for (const key in yearStateData) {
        const data = yearStateData[key];
        if (data.year === year) {
          states.push(data.state);
          z_handgun.push(data.handgun);
          z_long_gun.push(data.long_gun);
          z_total.push(data.total);
        }
      }

      this.frames.push({
        name: year,
        handgun: {
          locations: states,
          z: z_handgun
        },
        long_gun: {
          locations: states,
          z: z_long_gun
        },
        total: {
          locations: states,
          z: z_total
        }
      });

      this.sliderSteps.push({
        label: year,
        method: "animate",
        args: [[year], {
          mode: "immediate",
          transition: {duration: 300},
          frame: {duration: 300}
        }]
      });
    });
  }

  initMap() {
    const initialData = this.frames[0][this.currentDataType];
    const zmax = this.calculateZMax(this.currentDataType);
    
    const layout = this.getLayoutConfig(zmax);
    const data = this.getChartData(initialData);

    if (!this.plotlyChart) {
      this.plotlyChart = Plotly.newPlot('mapContainer', data, layout);
    } else {
      Plotly.react('mapContainer', data, layout);
    }

    this.addAnimationFrames();
  }

  calculateZMax(dataType) {
    const allValues = this.frames.flatMap(f => f[dataType].z);
    const sorted = [...allValues].sort((a,b) => a-b);
    return sorted[Math.floor(sorted.length * 0.98)];
  }

  getLayoutConfig(zmax) {
    return {
      geo: {
        scope: 'usa',
        showland: true,
        landcolor: 'rgb(217, 217, 217)',
      },
      updatemenus: [{
        type: "buttons",
        direction: "left",
        pad: {"r": 10, "t": 70},
        x: 0.1,
        y: 0,
        buttons: [{
          label: "播放",
          method: "animate",
          args: [null, {
            fromcurrent: true,
            transition: {duration: 200},
            frame: {duration: 500}
          }]
        }, {
          label: "暫停",
          method: "animate",
          args: [[null], {
            mode: "immediate",
            transition: {duration: 0},
            frame: {duration: 0}
          }]
        }]
      }],
      sliders: [{
        active: 0,
        steps: this.sliderSteps,
        x: 0.1,
        len: 0.9,
        pad: {t: 50, b: 10},
        currentvalue: {
          visible: true,
          prefix: "年份: ",
          font: {size: 20, color: "#666"}
        },
        transition: {duration: 300, easing: "cubic-in-out"}
      }],
      coloraxis: {
        cmin: 0,
        cmax: zmax,
        colorscale: 'Reds'
      },
      margin: {t: 30, l: 0, r: 0, b: 0}
    };
  }

  getChartData(initialData) {
    return [{
      type: 'choropleth',
      locationmode: 'USA-states',
      locations: initialData.locations,
      z: initialData.z,
      text: initialData.locations.map((loc, i) => 
        `${loc}: ${initialData.z[i].toLocaleString()}`),
      hoverinfo: 'text+location',
      coloraxis: 'coloraxis',
      colorbar: {
        title: '購買量'
      }
    }];
  }

  addAnimationFrames() {
    Plotly.addFrames('mapContainer', this.frames.map(frame => ({
      name: frame.name,
      data: [{
        locations: frame[this.currentDataType].locations,
        z: frame[this.currentDataType].z,
        text: frame[this.currentDataType].locations.map((loc, i) => 
          `${loc}: ${frame[this.currentDataType].z[i].toLocaleString()}`)
      }]
    })));
  }

  setupEventListeners() {
    document.getElementById('data-type').addEventListener('change', (e) => {
      this.currentDataType = e.target.value;
      this.initMap();
    });
  }

  showError(message) {
    const container = document.getElementById('mapContainer');
    container.innerHTML = `
      <div class="error-alert">
        <p>${message}</p>
        <button onclick="window.location.reload()">重新載入</button>
      </div>
    `;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  new GunPurchaseVisualizer();
});