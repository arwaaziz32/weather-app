import React, { useState, useEffect } from "react";
import { fetchWeather, fetchWeatherByCoords } from "./api/weather";
import { Toaster, toast } from "react-hot-toast";
import "./weather.css";

function LoadingSpinner() {
  return (
    <div className="flex justify-center items-center mt-10">
      <div className="animate-spin rounded-full h-12 w-12 border-t-4 border-purple-500 border-opacity-50"></div>
    </div>
  );
}

function SearchBar({ onSearch, onUseLocation }) {
  const [city, setCity] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (city.trim()) {
      onSearch(city);
      setCity("");
    }
  };

  return (
    <div className="glass p-3 mb-6 flex flex-col items-center gap-3">
      <form onSubmit={handleSubmit} className="w-full flex gap-2">
        <input
          type="text"
          value={city}
          onChange={(e) => setCity(e.target.value)}
          placeholder="Enter city"
          className="flex-1 px-4 py-2 rounded outline-none"
        />
      </form>
      <div className="flex gap-2 w-full justify-center lg:justify-start">
        <button
          type="submit"
          onClick={handleSubmit}
          className="bg-indigo-600 text-white px-7 py-2 rounded hover:bg-indigo-700 transition"
        >
          Search
        </button>
        <button
          type="button"
          onClick={onUseLocation}
          className="bg-emerald-500 text-white px-7 py-2 rounded hover:bg-emerald-600 transition"
        >
          Use My Location
        </button>
      </div>
    </div>
  );
}

function WeatherCard({ data }) {
  if (!data || !data.list || data.list.length === 0) return null;
  const today = data.list[0];
  const city = data.city.name;
  const country = data.city.country;
  const localTime = new Date().toLocaleTimeString();

  // SVG fallback for missing/broken icons
  const getFallbackSVG = (main) => {
    if (main === "Clear") {
      return (
        <svg width="40" height="40" className="mx-auto">
          <circle cx="20" cy="20" r="16" fill="yellow" />
        </svg>
      );
    } else if (main === "Clouds") {
      return (
        <svg width="40" height="40" className="mx-auto">
          <ellipse cx="20" cy="25" rx="16" ry="10" fill="lightgray" />
        </svg>
      );
    } else if (main === "Rain") {
      return (
        <svg width="40" height="40" className="mx-auto">
          <ellipse cx="20" cy="25" rx="16" ry="10" fill="lightgray" />
          <line x1="15" y1="35" x2="15" y2="30" stroke="blue" strokeWidth="2" />
          <line x1="25" y1="35" x2="25" y2="30" stroke="blue" strokeWidth="2" />
        </svg>
      );
    } else if (main === "Snow") {
      return (
        <svg width="40" height="40" className="mx-auto">
          <circle cx="20" cy="20" r="16" fill="white" stroke="lightgray" strokeWidth="2" />
        </svg>
      );
    } else {
      return (
        <svg width="40" height="40" className="mx-auto">
          <rect width="40" height="40" fill="gray" />
        </svg>
      );
    }
  };

  // Group forecasts by day (YYYY-MM-DD)
  const groupedByDay = {};
  data.list.forEach((item) => {
    const date = item.dt_txt.split(" ")[0];
    if (!groupedByDay[date]) groupedByDay[date] = [];
    groupedByDay[date].push(item);
  });

  // For each day, pick the forecast closest to 12:00 (midday)
  const dailyForecasts = Object.values(groupedByDay)
    .slice(0, 3)
    .map((dayList) => {
      let midday = dayList.find(f => f.dt_txt.includes("12:00:00"));
      if (!midday) {
        midday = dayList.reduce((prev, curr) => {
          const prevHour = parseInt(prev.dt_txt.split(" ")[1].split(":")[0], 10);
          const currHour = parseInt(curr.dt_txt.split(" ")[1].split(":")[0], 10);
          return Math.abs(currHour - 12) < Math.abs(prevHour - 12) ? curr : prev;
        });
      }
      return midday;
    });

  return (
    <div className="glass p-6 mt-6">
      <h2 className="text-2xl font-bold mb-2">
        {city}, {country}
      </h2>
      <p className="mb-2">{localTime}</p>
      <p className="text-lg mb-1">{today.weather[0].description}</p>
      <p className="text-4xl font-bold mb-1">
        {Math.round(today.main.temp)}°C
      </p>
      <div className="mt-6">
        <h3 className="text-lg font-semibold mb-3">3-Day Forecast</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {dailyForecasts.map((forecast, i) => {
            if (!forecast) return null;
            const iconCode = forecast.weather[0].icon;
            const main = forecast.weather[0].main;
            const validIcon = iconCode && /^[0-9]{2}[dn]$/.test(iconCode);
            return (
              <div
                key={i}
                className="bg-white/20 dark:bg-gray-700/60 p-3 rounded shadow text-sm"
              >
                <p className="font-medium">
                  {new Date(forecast.dt_txt).toLocaleDateString("en-US", {
                    weekday: "short",
                  })}
                </p>
                {validIcon ? (
                  <img
                    src={`https://openweathermap.org/img/wn/${iconCode}@2x.png`}
                    alt={forecast.weather[0].description}
                    className="w-10 h-10 mx-auto"
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.style.display = "none";
                    }}
                  />
                ) : (
                  getFallbackSVG(main)
                )}
                <p>{forecast.main.temp.toFixed(1)}°C</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function App() {
  const [weatherData, setWeatherData] = useState(null);
  const [loading, setLoading] = useState(false);

  const getWeatherClass = (weatherMain) => {
    switch (weatherMain) {
      case "Clear":
        return "sunny";
      case "Clouds":
        return "cloudy";
      case "Rain":
      case "Drizzle":
        return "rainy";
      case "Snow":
        return "snowy";
      case "Thunderstorm":
        return "stormy";
      case "Mist":
      case "Fog":
      case "Haze":
        return "foggy";
      default:
        return "";
    }
  };

  const saveSearch = (city) => {
    const history = JSON.parse(localStorage.getItem("weatherHistory")) || [];
    const updated = [city, ...history.filter((c) => c !== city)].slice(0, 5);
    localStorage.setItem("weatherHistory", JSON.stringify(updated));
  };

  const handleSearch = async (city) => {
    setLoading(true);
    try {
      const data = await fetchWeather(city);
      if (data.cod !== "200") throw new Error(data.message);
      setWeatherData(data);
      saveSearch(city);
      toast.success(`Weather for ${city} loaded!`, { id: "search-toast" });
    } catch (err) {
      toast.error("City not found or API error.", { id: "search-toast" });
      setWeatherData(null);
    }
    setLoading(false);
  };

  const fetchLocalWeather = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported by your browser.", {
        id: "geo-toast",
      });
      return;
    }

    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          const data = await fetchWeatherByCoords(latitude, longitude);
          setWeatherData(data);
          toast.success("Local weather loaded!", { id: "geo-toast" });
        } catch (err) {
          toast.error("Unable to fetch weather for your location.", {
            id: "geo-toast",
          });
        }
        setLoading(false);
      },
      () => {
        toast.error("Permission denied for geolocation.", {
          id: "geo-toast",
        });
        setLoading(false);
      }
    );
  };

  useEffect(() => {
    fetchLocalWeather();

    const interval = setInterval(() => {
      fetchLocalWeather();
    }, 1800000); // 30 minutes

    return () => clearInterval(interval);
  }, []);

  const weatherClass =
    weatherData && weatherData.list && weatherData.list[0]
      ? getWeatherClass(weatherData.list[0].weather[0].main)
      : "";

  return (
    <div className={`min-h-screen p-5 transition-colors duration-300 ${weatherClass}`}>
      {/* Logo in top left */}
      <img
        src="/weather.png"
        alt="Weather Logo"
        className="absolute top-1 left-2 w-32 h-32 object-contain z-10"
      />

      {/* Main content wrapped for desktop layout */}
      <div className="max-w-screen-md mx-auto mt-28 px-4">
        <Toaster position="top-right" />
        <SearchBar onSearch={handleSearch} onUseLocation={fetchLocalWeather} />
        {loading && <LoadingSpinner />}
        {weatherData && !loading && <WeatherCard data={weatherData} />}
      </div>
    </div>
  );
}

export default App;
