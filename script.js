// script.js

document.addEventListener("DOMContentLoaded", () => {
  const pokemonInput = document.getElementById("pokemon-input");
  const searchBtn = document.getElementById("search-btn");
  const surpriseMeBtn = document.getElementById("surprise-me-btn");
  const cancelBtn = document.getElementById("cancel-btn");

  const fetchStatus = document.getElementById("fetch-status");
  const pokemonSprite = document.getElementById("pokemon-sprite");
  const pokemonName = document.getElementById("pokemon-name");
  const pokemonId = document.getElementById("pokemon-id");
  const pokemonTypes = document.getElementById("pokemon-types");
  const pokemonFlavorText = document.getElementById("pokemon-flavor-text");
  const statHp = document.getElementById("stat-hp");
  const statAtk = document.getElementById("stat-atk");
  const statDef = document.getElementById("stat-def");
  const statSpa = document.getElementById("stat-spa");
  const statSpd = document.getElementById("stat-spd");
  const statSpe = document.getElementById("stat-spe");

  const lastSearchesList = document.getElementById("last-searches-list");
  const telemetryStatus = document.getElementById("telemetry-status");
  const telemetryTime = document.getElementById("telemetry-time");
  const telemetryCache = document.getElementById("telemetry-cache");
  const telemetryRetries = document.getElementById("telemetry-retries");

  const POKEAPI_BASE_URL = "https://pokeapi.co/api/v2/";
  let abortController = null;
  let lastSearches = [];

  // Helper function to update UI
  function updatePokemonDisplay(pokemonData, speciesData, telemetry = {}) {
    pokemonSprite.src =
      pokemonData.sprites.other["official-artwork"].front_default ||
      pokemonData.sprites.front_default;
    pokemonSprite.alt = pokemonData.name;
    pokemonName.textContent =
      pokemonData.name.charAt(0).toUpperCase() + pokemonData.name.slice(1);
    pokemonId.textContent = `#${pokemonData.id}`;

    pokemonTypes.innerHTML = "";
    pokemonData.types.forEach((typeInfo) => {
      const typeSpan = document.createElement("span");
      typeSpan.classList.add("type", typeInfo.type.name);
      typeSpan.textContent = typeInfo.type.name;
      pokemonTypes.appendChild(typeSpan);
    });

    const flavorTextEntry = speciesData.flavor_text_entries.find(
      (entry) => entry.language.name === "en" && entry.version.name === "sword"
    ); // Prioritize a specific version
    pokemonFlavorText.textContent = flavorTextEntry
      ? flavorTextEntry.flavor_text.replace(/\n|\f/g, " ")
      : "No flavor text available.";

    // Set border color of the card based on the primary type
    const primaryType = pokemonData.types[0].type.name;
    const pokemonDisplayCard = document.querySelector(".pokemon-display");
    if (primaryType) {
      pokemonDisplayCard.style.borderColor = `var(--type-${primaryType}-color)`;
    } else {
      pokemonDisplayCard.style.borderColor = ""; // Reset to default if no type
    }

    statHp.textContent = pokemonData.stats[0].base_stat;
    statAtk.textContent = pokemonData.stats[1].base_stat;
    statDef.textContent = pokemonData.stats[2].base_stat;
    statSpa.textContent = pokemonData.stats[3].base_stat;
    statSpd.textContent = pokemonData.stats[4].base_stat;
    statSpe.textContent = pokemonData.stats[5].base_stat;

    fetchStatus.textContent = `Fetched #${pokemonData.id} ${
      pokemonData.name.charAt(0).toUpperCase() + pokemonData.name.slice(1)
    }`;
    fetchStatus.style.backgroundColor = "#533483"; // Keep purple for success status

    updateTelemetry(telemetry);
    addSearchToHistory(pokemonData.id, pokemonData.name);
  }

  function updateTelemetry(telemetry) {
    telemetryStatus.textContent = telemetry.status || "—";
    telemetryTime.textContent = telemetry.time ? `${telemetry.time} ms` : "—";
    telemetryCache.textContent = telemetry.fromCache ? "Yes" : "No";
    telemetryRetries.textContent =
      telemetry.retries !== undefined ? telemetry.retries : "0";
  }

  function addSearchToHistory(id, name) {
    const searchEntry = `#${id} ${
      name.charAt(0).toUpperCase() + name.slice(1)
    }`;
    // Ensure unique entries and limit to 5
    lastSearches = lastSearches.filter((item) => item !== searchEntry);
    lastSearches.unshift(searchEntry);
    if (lastSearches.length > 5) {
      lastSearches.pop();
    }
    renderSearchHistory();
  }

  function renderSearchHistory() {
    lastSearchesList.innerHTML = "";
    lastSearches.forEach((search) => {
      const li = document.createElement("li");
      li.textContent = search;
      li.style.cursor = "pointer";
      li.addEventListener("click", () => {
        const idMatch = search.match(/#(\d+)/);
        if (idMatch) {
          pokemonInput.value = idMatch[1];
          // Choose a fetching style for history clicks, e.g., async/await
          fetchPokemonAsync(idMatch[1]);
        }
      });
      lastSearchesList.appendChild(li);
    });
  }

  // Initial display (example for Victini) - this will be overwritten by actual fetches later
  const initialPokemonData = {
    id: 494,
    name: "victini",
    sprites: {
      other: {
        "official-artwork": {
          front_default:
            "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/494.png",
        },
      },
      front_default:
        "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/494.png",
    },
    types: [{ type: { name: "psychic" } }, { type: { name: "fire" } }],
    stats: [
      { base_stat: 100 }, // HP
      { base_stat: 100 }, // ATK
      { base_stat: 100 }, // DEF
      { base_stat: 100 }, // SpA
      { base_stat: 100 }, // SpD
      { base_stat: 100 }, // SPE
    ],
  };
  const initialSpeciesData = {
    flavor_text_entries: [
      {
        flavor_text:
          "This Pokémon brings victory. It is said that Trainers with Victini always win, regardless of the type of encounter.",
        language: { name: "en" },
        version: { name: "sword" },
      },
    ],
  };
  updatePokemonDisplay(initialPokemonData, initialSpeciesData, {
    status: "200",
    time: "123",
    fromCache: true,
    retries: 0,
  });

  // Async Style 1: Callback (simulated)
  function fetchPokemonCallback(query, callback) {
    fetchStatus.textContent = `Loading ${query}... (Callback)`;
    fetchStatus.style.backgroundColor = "#f0ad4e"; // Orange for loading
    const startTime = Date.now();

    abortController = new AbortController();
    const signal = abortController.signal;

    setTimeout(() => {
      fetch(`${POKEAPI_BASE_URL}pokemon/${query}`, { signal })
        .then((response) => {
          if (!response.ok)
            throw new Error(`HTTP error! status: ${response.status}`);
          return response.json();
        })
        .then((pokemonData) => {
          fetch(`${POKEAPI_BASE_URL}pokemon-species/${query}`, { signal })
            .then((response) => {
              if (!response.ok)
                throw new Error(`HTTP error! status: ${response.status}`);
              return response.json();
            })
            .then((speciesData) => {
              const telemetry = {
                status: "200",
                time: Date.now() - startTime,
                fromCache: false,
                retries: 0,
              };
              callback(null, pokemonData, speciesData, telemetry);
            })
            .catch((error) => {
              if (error.name === "AbortError") {
                callback(
                  { message: "Request cancelled.", name: "AbortError" },
                  null,
                  null,
                  null
                );
              } else {
                callback(error, null, null, null);
              }
            });
        })
        .catch((error) => {
          if (error.name === "AbortError") {
            callback(
              { message: "Request cancelled.", name: "AbortError" },
              null,
              null,
              null
            );
          } else {
            callback(error, null, null, null);
          }
        });
    }, 1000); // Simulate network delay
  }

  // Async Style 2: Promise chaining
  function fetchPokemonPromise(query) {
    fetchStatus.textContent = `Loading ${query}... (Promise)`;
    fetchStatus.style.backgroundColor = "#5bc0de"; // Blue for loading
    const startTime = Date.now();

    abortController = new AbortController();
    const signal = abortController.signal;

    return fetch(`${POKEAPI_BASE_URL}pokemon/${query}`, { signal })
      .then((response) => {
        if (!response.ok)
          throw new Error(`HTTP error! status: ${response.status}`);
        return response.json();
      })
      .then((pokemonData) => {
        return fetch(`${POKEAPI_BASE_URL}pokemon-species/${query}`, { signal })
          .then((response) => {
            if (!response.ok)
              throw new Error(`HTTP error! status: ${response.status}`);
            return response.json();
          })
          .then((speciesData) => {
            const telemetry = {
              status: "200",
              time: Date.now() - startTime,
              fromCache: false,
              retries: 0,
            };
            return { pokemonData, speciesData, telemetry };
          });
      });
  }

  // Async Style 3: async/await (final production handler)
  async function fetchPokemonAsync(query) {
    fetchStatus.textContent = `Loading ${query}... (Async/Await)`;
    fetchStatus.style.backgroundColor = "#5cb85c"; // Green for loading
    const startTime = Date.now();

    abortController = new AbortController();
    const signal = abortController.signal;

    try {
      const pokemonResponse = await fetch(
        `${POKEAPI_BASE_URL}pokemon/${query}`,
        { signal }
      );
      if (!pokemonResponse.ok)
        throw new Error(`HTTP error! status: ${pokemonResponse.status}`);
      const pokemonData = await pokemonResponse.json();

      const speciesResponse = await fetch(
        `${POKEAPI_BASE_URL}pokemon-species/${query}`,
        { signal }
      );
      if (!speciesResponse.ok)
        throw new Error(`HTTP error! status: ${speciesResponse.status}`);
      const speciesData = await speciesResponse.json();

      const telemetry = {
        status: "200",
        time: Date.now() - startTime,
        fromCache: false,
        retries: 0,
      };
      updatePokemonDisplay(pokemonData, speciesData, telemetry);
    } catch (error) {
      if (error.name === "AbortError") {
        fetchStatus.textContent = "Request cancelled.";
        fetchStatus.style.backgroundColor = "#d9534f"; // Red for cancelled
        updateTelemetry({
          status: "Cancelled",
          time: Date.now() - startTime,
          fromCache: false,
          retries: 0,
        });
      } else {
        fetchStatus.textContent = `Error: ${error.message}`;
        fetchStatus.style.backgroundColor = "#d9534f"; // Red for error
        updateTelemetry({
          status: "Error",
          time: Date.now() - startTime,
          fromCache: false,
          retries: 0,
        });
      }
      console.error("Fetch error:", error);
    }
  }

  // Event Listeners
  searchBtn.addEventListener("click", () => {
    const query = pokemonInput.value.toLowerCase().trim();
    if (query) {
      const startTime = Date.now();
      fetchPokemonAsync(query) // Using async/await for search
        .then(() => {})
        .catch((error) => {
          if (error.name === "AbortError") {
            fetchStatus.textContent = "Request cancelled.";
            fetchStatus.style.backgroundColor = "#d9534f";
            updateTelemetry({
              status: "Cancelled",
              time: Date.now() - startTime,
              fromCache: false,
              retries: 0,
            });
          } else {
            fetchStatus.textContent = `Error: ${error.message}`;
            fetchStatus.style.backgroundColor = "#d9534f";
            updateTelemetry({
              status: "Error",
              time: Date.now() - startTime,
              fromCache: false,
              retries: 0,
            });
          }
          console.error("Fetch error:", error);
        });
    }
  });

  surpriseMeBtn.addEventListener("click", async () => {
    const randomId = Math.floor(Math.random() * 898) + 1;
    pokemonInput.value = randomId; // Update input with random ID
    fetchPokemonAsync(randomId.toString()); // Using async/await for surprise me
  });

  cancelBtn.addEventListener("click", () => {
    if (abortController) {
      abortController.abort();
      fetchStatus.textContent = "Request cancelled.";
      fetchStatus.style.backgroundColor = "#d9534f";
      updateTelemetry({
        status: "Cancelled",
        time: "—",
        fromCache: false,
        retries: 0,
      });
    }
  });

  // Initialize last searches with the example Victini
  addSearchToHistory(494, "Victini");
});
