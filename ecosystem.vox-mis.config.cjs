module.exports = {
  apps: [
    {
      name: 'vox-mis-api',
      cwd: '/var/www/projects/apps/vox_mis/apps/api',
      script: 'dist/server.js',
      interpreter: 'node',
      env: {
        NODE_ENV: 'production',
        PORT: 1005,
      },
      env_file: '/var/www/projects/apps/vox_mis/.env',
      error_file: '/var/log/vox-mis-api-error.log',
      out_file: '/var/log/vox-mis-api-out.log',
      time: true,
      autorestart: true,
      watch: false,
      max_memory_restart: '1G',
    },
    {
      name: 'vox-mis-web',
      cwd: '/var/www/projects/apps/vox_mis/apps/web',
      script: 'node_modules/next/dist/bin/next',
      args: 'start -p 1006',
      interpreter: 'node',
      env: {
        NODE_ENV: 'production',
        PORT: 1006,
      },
      error_file: '/var/log/vox-mis-web-error.log',
      out_file: '/var/log/vox-mis-web-out.log',
      time: true,
      autorestart: true,
      watch: false,
      max_memory_restart: '1G',
    },
  ],
};
