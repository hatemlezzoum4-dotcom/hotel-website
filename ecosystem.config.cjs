// PM2 process file for a Hostinger VPS. Run from the standalone folder: pm2 start ecosystem.config.cjs
module.exports = {
  apps: [
    {
      name: "hotel-el-sahel",
      script: "server.js",
      instances: 1, // the in-memory rate limiter assumes a single instance
      exec_mode: "fork",
      env: { NODE_ENV: "production", PORT: 3000, HOSTNAME: "127.0.0.1" },
      max_memory_restart: "512M",
    },
  ],
};
