const API_KEY = "4c28c579486fabea30a0a195193c7117";

/* Global state */
let currentAQI = null;
let forecastData = [];

/* Format date nicely */
function formatDate(date) {
  return date.toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

/* Fetch weather, AQI and forecast */
async function getWeather() {
  const city = cityInput.value.trim();
  if (!city) return alert("Enter city name");

  try {
    const weatherRes = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?q=${city}&units=metric&appid=${API_KEY}`
    );
    if (!weatherRes.ok) throw new Error();

    const weather = await weatherRes.json();

    cityName.innerText = weather.name;
    temp.innerText = weather.main.temp.toFixed(1);
    humidity.innerText = weather.main.humidity;
    wind.innerText = weather.wind.speed.toFixed(2);

    displayDate.innerText = `Weather & AQI for: ${formatDate(new Date())}`;

    const aqiRes = await fetch(
      `https://api.openweathermap.org/data/2.5/air_pollution?lat=${weather.coord.lat}&lon=${weather.coord.lon}&appid=${API_KEY}`
    );
    const aqiData = await aqiRes.json();
    currentAQI = aqiData.list[0].main.aqi;
    aqi.innerText = currentAQI;

    showHealthAdvice(currentAQI);
    await fetchForecast(weather.coord.lat, weather.coord.lon);

  } catch {
    alert("Failed to fetch weather data");
  }
}

/* Fetch 5-day forecast */
async function fetchForecast(lat, lon) {
  const res = await fetch(
    `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&units=metric&appid=${API_KEY}`
  );
  const data = await res.json();
  forecastData = data.list;
}

/* AQI health advisory */
function showHealthAdvice(aqiVal) {
  healthAdvice.className = "advice";

  if (aqiVal <= 2) {
    healthAdvice.innerText = "Good air quality – safe for outdoor activities";
    healthAdvice.classList.add("good");
  } else if (aqiVal === 3) {
    healthAdvice.innerText = "Moderate air quality – basic precautions recommended";
    healthAdvice.classList.add("moderate");
  } else {
    healthAdvice.innerText = "Poor air quality – avoid long outdoor exposure";
    healthAdvice.classList.add("poor");
  }
}

/* Activity planner */
function planActivity() {
  if (!forecastData.length || currentAQI === null) {
    alert("Check weather first");
    return;
  }

  const activity = document.getElementById("activity").value;
  const offset = parseInt(document.getElementById("day").value);

  if (!activity) {
    alert("Select an activity");
    return;
  }

  const selectedDate = new Date();
  selectedDate.setDate(selectedDate.getDate() + offset);

  const dayForecast = forecastData.filter(item =>
    new Date(item.dt_txt).toDateString() === selectedDate.toDateString()
  );

  generateActivityAdvice(activity, dayForecast, selectedDate);
}

/* Activity decision logic */
function generateActivityAdvice(activity, dayForecast, date) {
  const isRaining = dayForecast.some(
    i => i.weather[0].main === "Rain" || i.weather[0].main === "Thunderstorm"
  );

  if (activity === "Picnic") {
    if (isRaining)
      return activityResult.innerHTML =
        `${formatDate(date)}<br>Picnic not recommended due to rain. Consider indoor outing.`;

    if (currentAQI === 5)
      return activityResult.innerHTML =
        `${formatDate(date)}<br>Picnic not recommended due to very poor air quality.`;

    if (currentAQI === 4)
      return activityResult.innerHTML =
        `${formatDate(date)}<br>Picnic can be planned. Prefer green areas away from traffic.`;

    return activityResult.innerHTML =
      `${formatDate(date)}<br>Picnic is suitable for the day.`;
  }

  if (currentAQI === 5)
    return activityResult.innerHTML =
      `${formatDate(date)}<br>Outdoor activity not recommended. Consider indoor exercise.`;

  const morning = dayForecast.filter(i => {
    const h = new Date(i.dt_txt).getHours();
    return h >= 6 && h <= 10 && i.main.temp >= 12 && i.main.temp <= 32;
  });

  const evening = dayForecast.filter(i => {
    const h = new Date(i.dt_txt).getHours();
    return h >= 16 && h <= 19 && i.main.temp >= 15 && i.main.temp <= 35;
  });

  let result = `${formatDate(date)}<br>${activity} can be planned.`;

  if (morning.length)
    result += `<br>Morning: ${formatTime(morning[0])}`;

  if (evening.length)
    result += `<br>Evening: ${formatTime(evening[0])}`;

  result += `<br>Duration: 1–1.5 hours. Mask: ${currentAQI >= 3 ? "Recommended" : "Not required"}.`;

  activityResult.innerHTML = result;
}

/* Time formatter */
function formatTime(item) {
  return new Date(item.dt_txt).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit"
  });
}

/* City comparison */
async function compareCities() {
  if (!compare1.value || !compare2.value)
    return alert("Enter both city names");

  const d1 = await fetchCityData(compare1.value);
  const d2 = await fetchCityData(compare2.value);

  compareResult.innerHTML =
    `${compare1.value}: ${d1.temp}°C, AQI ${d1.aqi}, Humidity ${d1.humidity}%<br>
     ${compare2.value}: ${d2.temp}°C, AQI ${d2.aqi}, Humidity ${d2.humidity}%`;
}

async function fetchCityData(city) {
  const w = await fetch(
    `https://api.openweathermap.org/data/2.5/weather?q=${city}&units=metric&appid=${API_KEY}`
  ).then(r => r.json());

  const a = await fetch(
    `https://api.openweathermap.org/data/2.5/air_pollution?lat=${w.coord.lat}&lon=${w.coord.lon}&appid=${API_KEY}`
  ).then(r => r.json());

  return { temp: w.main.temp, humidity: w.main.humidity, aqi: a.list[0].main.aqi };
}
