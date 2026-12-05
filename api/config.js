const redis = {
  url: 'https://key-sheepdog-133057.upstash.io',
  token: 'gQAAAAAAAgfBAAIgcDJlY2M1MzJhMTNiNzI0ZjI5YWU4OTA4NjI2OWIyODFiMw'
};

const ai = {
  apiKey: 'sk-local-e0e6128ceb57c153bb14daefbf513400852f75204d681522'
};

module.exports = async function (req, res) {
  res.statusCode = 404;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify({ error: 'Not found' }));
};

module.exports.redis = redis;
module.exports.ai = ai;
