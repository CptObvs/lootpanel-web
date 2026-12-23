// API for `npm start`. Use another one with: API_URL=https://miner.example.com npm start
const remote = process.env.API_URL;
const target = remote ?? 'http://127.0.0.1:8000';

export default {
  // A local API needs the original host to recognize the requests of the bots' web UIs as its own.
  '/api': { target, changeOrigin: !!remote, ws: true },
};
