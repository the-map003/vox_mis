module.exports = {
  apps: [
    {
      name: 'vox-mis-api',
      cwd: '/var/www/projects/apps/vox_mis',
      script: 'pnpm',
      args: '--filter api dev',
      env: {
        NODE_ENV: 'production',
        PORT: 1001
      },
      error_file: '/var/log/vox-mis-api-error.log',
      out_file: '/var/log/vox-mis-api-out.log',
      time: true,
      autorestart: true,
      watch: false,
      max_memory_restart: '1G'
    },
    {
      name: 'vox-mis-web',
      cwd: '/var/www/projects/apps/vox_mis/apps/web',
      script: 'pnpm',
      args: 'dev',
      env: {
        NODE_ENV: 'development',
        PORT: 1000
      },
      error_file: '/var/log/vox-mis-web-error.log',
      out_file: '/var/log/vox-mis-web-out.log',
      time: true,
      autorestart: true,
      watch: false,
      max_memory_restart: '1G'
    }
  ]
};
