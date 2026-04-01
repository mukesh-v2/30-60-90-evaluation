module.exports = {
  apps: [
    {
      name: 'estep',
      script: 'node_modules/.bin/next',
      args: 'start -p 4010',
      cwd: './',
      instances: 1,
      autorestart: true,
      watch: false,
      env: {
        NODE_ENV: 'production',
        PORT: 4010,
      },
    },
    {
      name: 'estep-scheduler',
      script: 'node_modules/.bin/tsx',
      args: 'scheduler/index.ts',
      cwd: './',
      instances: 1,
      autorestart: true,
      watch: false,
      cron_restart: '0 8 * * *',
      env: {
        NODE_ENV: 'production',
      },
    },
  ],
}