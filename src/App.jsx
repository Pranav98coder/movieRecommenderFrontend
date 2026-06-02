import React, { useState, useEffect } from "react";

const TMDB_API_KEY = import.meta.env.VITE_TMDB_API_KEY;
const BACKEND_URL = import.meta.env.VITE_FLASK_BACKEND_URL;

export default function App() {
  const [allMovies, setAllMovies] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [filteredOptions, setFilteredOptions] = useState([]);
  const [selectedMovie, setSelectedMovie] = useState("");
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`${BACKEND_URL}/movies`)
      .then((res) => res.json())
      .then((data) => setAllMovies(data))
      .catch((err) => console.error("Error linking to Flask service:", err));
  }, []);

  useEffect(() => {
    if (searchQuery.trim() === "" || selectedMovie === searchQuery) {
      setFilteredOptions([]);
    } else {
      const filtered = allMovies
        .filter((m) => m.toLowerCase().includes(searchQuery.toLowerCase()))
        .slice(0, 6); // Limit UI to 6 matching hints
      setFilteredOptions(filtered);
    }
  }, [searchQuery, allMovies, selectedMovie]);

  const handleRecommend = async () => {
    if (!selectedMovie) return;
    setLoading(true);
    setError("");
    setRecommendations([]);

    try {
      const response = await fetch(`${BACKEND_URL}/recommend`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ movie: selectedMovie }),
      });
      const result = await response.json();

      if (!result.success) throw new Error(result.error);

      const hydatedData = await Promise.all(
        result.data.map(async (movie) => {
          try {
            const tmdbRes = await fetch(
              `https://api.themoviedb.org/3/movie/${movie.id}?api_key=${TMDB_API_KEY}`,
            );
            const tmdbData = await tmdbRes.json();
            return {
              ...movie,
              poster: tmdbData.poster_path
                ? `https://image.tmdb.org/t/p/w500${tmdbData.poster_path}`
                : "https://via.placeholder.com/500x750?text=No+Poster",
            };
          } catch {
            return {
              ...movie,
              poster: "https://via.placeholder.com/500x750?text=No+Poster",
            };
          }
        }),
      );

      setRecommendations(hydatedData);
    } catch (err) {
      setError(err.message || "Failed to fetch predictions.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center py-12 px-4">
      {/* Brand Heading */}
      <header className="text-center mb-12">
        <h1 className="text-4xl font-extrabold tracking-tight bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
          CineGenie
        </h1>
        <p className="text-slate-400 mt-2 text-sm">
          Next-level movie recommendations at your fingertips
        </p>
        <p className="text-slate-400 mt-2 text-sm">
          No more endless scrolling—just type a movie and get instant
          suggestions!
        </p>
      </header>

      {/* Input Form Controls */}
      <div className="w-full max-w-md relative z-50 mb-12">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <input
              type="text"
              placeholder="Search movie from dataset..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-4 py-3 bg-slate-900 border border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-100"
            />

            {/* Auto-suggest Overlay */}
            {filteredOptions.length > 0 && (
              <ul className="absolute left-0 right-0 mt-2 bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-2xl">
                {filteredOptions.map((movie, idx) => (
                  <li
                    key={idx}
                    onClick={() => {
                      setSelectedMovie(movie);
                      setSearchQuery(movie);
                      setFilteredOptions([]);
                    }}
                    className="px-4 py-2 text-sm hover:bg-slate-800 cursor-pointer text-slate-300 hover:text-white transition-colors"
                  >
                    {movie}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <button
            onClick={handleRecommend}
            disabled={
              loading || !selectedMovie || searchQuery !== selectedMovie
            }
            className="px-6 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-500 text-sm font-semibold rounded-xl transition-all active:scale-95"
          >
            {loading ? "Processing..." : "Recommend"}
          </button>
        </div>
        {error && <p className="text-xs text-red-400 mt-2 px-1">{error}</p>}
      </div>

      {/* Results Deck */}
      <main className="w-full max-w-5xl">
        {loading && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-6">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="animate-pulse space-y-3">
                <div className="bg-slate-900 aspect-[2/3] rounded-xl border border-slate-800" />
                <div className="h-4 bg-slate-900 rounded w-3/4 mx-auto" />
              </div>
            ))}
          </div>
        )}

        {!loading && recommendations.length > 0 && (
          <div>
            <h2 className="text-sm font-medium text-slate-400 mb-6 uppercase tracking-wider">
              Recommendations based on{" "}
              <span className="text-indigo-400 font-bold">
                "{selectedMovie}"
              </span>
              :
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-6">
              {recommendations.map((movie) => (
                <div
                  key={movie.id}
                  className="group flex flex-col bg-slate-900 rounded-xl overflow-hidden border border-slate-800/60 hover:border-indigo-500/50 transition-all duration-300 shadow-xl"
                >
                  <div className="aspect-[2/3] overflow-hidden bg-slate-950">
                    <img
                      src={movie.poster}
                      alt={movie.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <div className="p-3 text-center flex-1 flex items-center justify-center">
                    <h3 className="font-semibold text-xs text-slate-200 line-clamp-2">
                      {movie.title}
                    </h3>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
