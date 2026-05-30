module.exports = {
  apps: [
    {
      name: 'vox_mis-api',
      cwd: '/var/www/projects/apps/vox_mis',
      script: 'pnpm',
      args: '--filter api dev',
      interpreter: 'node',
      env: {
        NODE_ENV: 'production',
        PORT: 3001
      },
      error_file: '/var/log/pm2/vox_mis-api-error.log',
      out_file: '/var/log/pm2/vox_mis-api-out.log',
      log_file: '/var/log/pm2/vox_mis-api-combined.log',
      time: true,
      autorestart: true,
      watch: false,
      max_memory_restart: '1G'
    },
    {
      name: 'vox_mis-web',
      cwd: '/var/www/projects/apps/vox_mis',
      script: 'pnpm',
      args: '--filter web dev',
      interpreter: 'node',
      env: {
        NODE_ENV: 'production',
        PORT: 3000
      },
      error_file: '/var/log/pm2/vox_mis-web-error.log',
      out_file: '/var/log/pm2/vox_mis-web-out.log',
      log_file: '/var/log/pm2/vox_mis-web-combined.log',
      time: true,
      autorestart: true,
      watch: false,
      max_memory_restart: '1G'
    }
  ]
};
