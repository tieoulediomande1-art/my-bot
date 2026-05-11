const axios = require('axios');
require('dotenv').config();

class APIManager {
    constructor() {
        this.openWeatherKey = process.env.OPENWEATHER_API_KEY;
        this.newsApiKey = process.env.NEWSAPI_KEY;
        this.coinMarketCapKey = process.env.COINMARKETCAP_API_KEY;
    }

    // === MÉTÉO ===
    
    async getWeather(city) {
        try {
            if (!this.openWeatherKey || this.openWeatherKey === 'votre_cle_openweather') {
                return {
                    error: true,
                    message: '⚠️ API météo non configurée. Ajoutez OPENWEATHER_API_KEY dans .env'
                };
            }

            const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${this.openWeatherKey}&units=metric&lang=fr`;
            const response = await axios.get(url);
            const data = response.data;

            return {
                error: false,
                city: data.name,
                country: data.sys.country,
                temp: Math.round(data.main.temp),
                feels_like: Math.round(data.main.feels_like),
                humidity: data.main.humidity,
                description: data.weather[0].description,
                icon: data.weather[0].main,
                wind: data.wind.speed
            };
        } catch (error) {
            return {
                error: true,
                message: error.response?.status === 404 ? 
                    '❌ Ville non trouvée' : 
                    '❌ Erreur lors de la récupération de la météo'
            };
        }
    }

    async getForecast(city, days = 3) {
        try {
            if (!this.openWeatherKey || this.openWeatherKey === 'votre_cle_openweather') {
                return {
                    error: true,
                    message: '⚠️ API météo non configurée'
                };
            }

            const url = `https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(city)}&appid=${this.openWeatherKey}&units=metric&lang=fr`;
            const response = await axios.get(url);
            const data = response.data;

            const forecasts = [];
            const dates = new Set();
            
            for (const item of data.list) {
                const date = item.dt_txt.split(' ')[0];
                if (!dates.has(date) && dates.size < days) {
                    dates.add(date);
                    forecasts.push({
                        date: date,
                        temp_min: Math.round(item.main.temp_min),
                        temp_max: Math.round(item.main.temp_max),
                        description: item.weather[0].description
                    });
                }
            }

            return {
                error: false,
                city: data.city.name,
                forecasts: forecasts
            };
        } catch (error) {
            return {
                error: true,
                message: '❌ Erreur lors de la récupération des prévisions'
            };
        }
    }

    // === CRYPTOMONNAIES ===

    async getCryptoPrice(symbol = 'BTC') {
        try {
            // API gratuite sans clé
            const url = `https://api.coingecko.com/api/v3/simple/price?ids=${this.getCoinId(symbol)}&vs_currencies=usd,eur&include_24hr_change=true`;
            const response = await axios.get(url);
            const coinId = this.getCoinId(symbol);
            const data = response.data[coinId];

            if (!data) {
                return {
                    error: true,
                    message: '❌ Crypto non trouvée'
                };
            }

            return {
                error: false,
                symbol: symbol.toUpperCase(),
                usd: data.usd,
                eur: data.eur,
                change_24h: data.usd_24h_change?.toFixed(2)
            };
        } catch (error) {
            return {
                error: true,
                message: '❌ Erreur lors de la récupération du prix'
            };
        }
    }

    getCoinId(symbol) {
        const mapping = {
            'BTC': 'bitcoin',
            'ETH': 'ethereum',
            'BNB': 'binancecoin',
            'XRP': 'ripple',
            'ADA': 'cardano',
            'DOGE': 'dogecoin',
            'SOL': 'solana',
            'DOT': 'polkadot',
            'MATIC': 'matic-network',
            'AVAX': 'avalanche-2'
        };
        return mapping[symbol.toUpperCase()] || symbol.toLowerCase();
    }

    async getTopCryptos(limit = 10) {
        try {
            const url = `https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=${limit}&page=1`;
            const response = await axios.get(url);
            
            return {
                error: false,
                cryptos: response.data.map(coin => ({
                    name: coin.name,
                    symbol: coin.symbol.toUpperCase(),
                    price: coin.current_price,
                    change_24h: coin.price_change_percentage_24h?.toFixed(2),
                    market_cap: coin.market_cap
                }))
            };
        } catch (error) {
            return {
                error: true,
                message: '❌ Erreur lors de la récupération des cryptos'
            };
        }
    }

    // === ACTUALITÉS ===

    async getNews(category = 'general', country = 'fr') {
        try {
            if (!this.newsApiKey || this.newsApiKey === 'votre_cle_newsapi') {
                // API gratuite sans clé (limitée)
                return this.getNewsAlternative(category);
            }

            const url = `https://newsapi.org/v2/top-headlines?country=${country}&category=${category}&apiKey=${this.newsApiKey}`;
            const response = await axios.get(url);
            
            return {
                error: false,
                articles: response.data.articles.slice(0, 5).map(article => ({
                    title: article.title,
                    description: article.description,
                    url: article.url,
                    source: article.source.name,
                    publishedAt: article.publishedAt
                }))
            };
        } catch (error) {
            return {
                error: true,
                message: '❌ Erreur lors de la récupération des news'
            };
        }
    }

    async getNewsAlternative(category) {
        // Alternative sans API key (RSS feeds ou scraping léger)
        return {
            error: false,
            articles: [
                {
                    title: '📰 Configurez NewsAPI pour voir les actualités',
                    description: 'Ajoutez votre clé NEWSAPI_KEY dans le fichier .env',
                    url: 'https://newsapi.org',
                    source: 'Configuration'
                }
            ]
        };
    }

    // === TRADUCTION ===

    async translate(text, targetLang = 'en') {
        try {
            // Utilisation d'une API de traduction gratuite
            const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${targetLang}&dt=t&q=${encodeURIComponent(text)}`;
            const response = await axios.get(url);
            
            const translated = response.data[0].map(item => item[0]).join('');
            const sourceLang = response.data[2];
            
            return {
                error: false,
                original: text,
                translated: translated,
                from: sourceLang,
                to: targetLang
            };
        } catch (error) {
            return {
                error: true,
                message: '❌ Erreur lors de la traduction'
            };
        }
    }

    // === YOUTUBE ===

    async searchYouTube(query) {
        try {
            const { GetListByKeyword } = require('youtube-search-api');
            const results = await GetListByKeyword(query, false, 5);
            
            return {
                error: false,
                videos: results.items.map(video => ({
                    title: video.title,
                    channel: video.channelTitle,
                    duration: video.length?.simpleText || 'N/A',
                    views: video.viewCount || 'N/A',
                    url: `https://www.youtube.com/watch?v=${video.id}`,
                    thumbnail: video.thumbnail.thumbnails[0].url
                }))
            };
        } catch (error) {
            return {
                error: true,
                message: '❌ Erreur lors de la recherche YouTube'
            };
        }
    }

    // === WIKIPEDIA ===

    async searchWikipedia(query, lang = 'fr') {
        try {
            const url = `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(query)}`;
            const response = await axios.get(url);
            const data = response.data;

            return {
                error: false,
                title: data.title,
                extract: data.extract,
                url: data.content_urls.desktop.page,
                thumbnail: data.thumbnail?.source
            };
        } catch (error) {
            return {
                error: true,
                message: error.response?.status === 404 ?
                    '❌ Article non trouvé sur Wikipedia' :
                    '❌ Erreur lors de la recherche Wikipedia'
            };
        }
    }

    // === CITATIONS ALÉATOIRES ===

    async getRandomQuote() {
        try {
            const url = 'https://api.quotable.io/random';
            const response = await axios.get(url);
            const data = response.data;

            // Traduire en français
            const translated = await this.translate(data.content, 'fr');

            return {
                error: false,
                quote: translated.error ? data.content : translated.translated,
                author: data.author,
                original: data.content
            };
        } catch (error) {
            return {
                error: true,
                message: '❌ Erreur lors de la récupération de la citation'
            };
        }
    }

    // === BLAGUES ===

    async getJoke() {
        try {
            const url = 'https://official-joke-api.appspot.com/random_joke';
            const response = await axios.get(url);
            const data = response.data;

            // Traduire en français
            const setup = await this.translate(data.setup, 'fr');
            const punchline = await this.translate(data.punchline, 'fr');

            return {
                error: false,
                setup: setup.error ? data.setup : setup.translated,
                punchline: punchline.error ? data.punchline : punchline.translated
            };
        } catch (error) {
            // Fallback avec blagues françaises
            const blagues = [
                { setup: "Pourquoi les plongeurs plongent-ils toujours en arrière ?", punchline: "Parce que sinon ils tombent dans le bateau !" },
                { setup: "Qu'est-ce qu'un crocodile qui surveille une autoroute ?", punchline: "Un Lacoste garde !" },
                { setup: "Comment appelle-t-on un chat tombé dans un pot de peinture ?", punchline: "Un chat-peint !" }
            ];
            const random = blagues[Math.floor(Math.random() * blagues.length)];
            
            return {
                error: false,
                setup: random.setup,
                punchline: random.punchline
            };
        }
    }

    // === FAITS INTÉRESSANTS ===

    async getRandomFact() {
        try {
            const url = 'https://uselessfacts.jsph.pl/random.json?language=en';
            const response = await axios.get(url);
            const fact = response.data.text;

            // Traduire en français
            const translated = await this.translate(fact, 'fr');

            return {
                error: false,
                fact: translated.error ? fact : translated.translated,
                original: fact
            };
        } catch (error) {
            const faits = [
                "🦒 Les girafes peuvent nettoyer leurs oreilles avec leur langue de 50cm !",
                "🐙 Les pieuvres ont trois cœurs et du sang bleu.",
                "🍯 Le miel ne se périme jamais !",
                "🌍 Il y a plus d'arbres sur Terre que d'étoiles dans la Voie lactée.",
                "⚡ La foudre est 5 fois plus chaude que la surface du Soleil."
            ];
            
            return {
                error: false,
                fact: faits[Math.floor(Math.random() * faits.length)]
            };
        }
    }

    // === TAUX DE CHANGE ===

    async getExchangeRate(from = 'USD', to = 'EUR') {
        try {
            const url = `https://api.exchangerate-api.com/v4/latest/${from.toUpperCase()}`;
            const response = await axios.get(url);
            const rate = response.data.rates[to.toUpperCase()];

            if (!rate) {
                return {
                    error: true,
                    message: '❌ Devise non trouvée'
                };
            }

            return {
                error: false,
                from: from.toUpperCase(),
                to: to.toUpperCase(),
                rate: rate,
                date: response.data.date
            };
        } catch (error) {
            return {
                error: true,
                message: '❌ Erreur lors de la récupération du taux'
            };
        }
    }
}

module.exports = APIManager;
