const axios = require('axios');

const getExchangeRate = async (from, to) => {
    if (from === to) return 1;
    try {
        const url = `https://api.exchangerate-api.com/v4/latest/${from}`;
        const response = await axios.get(url);
        if (response.data && response.data.rates) {
            return response.data.rates[to] || 1;
        }
        return 1;
    } catch (err) {
        console.error('Currency conversion error:', err.message);
        return 1; // Fallback to 1:1 if API fails
    }
};

module.exports = { getExchangeRate };
